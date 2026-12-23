// ─────────────────────────────────────────────────────────────
// contexts/AuthContext.tsx — Authentication React Context
//
// This provider deliberately does NOT write to `zl_user` itself. It used to
// overwrite the record the backend had just persisted with a smaller "legacy"
// shape — dropping id, email and managerId, and mapping admin down to manager.
// The result was that after any page refresh the signed-in user had no id, and
// admins silently lost admin rights. The backend is the only writer now.
// ─────────────────────────────────────────────────────────────

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import * as backend from '../backend/mockBackend';
import * as db from '../backend/db';
import type { User } from '../backend/types';
import {
  BACKUP_KEYS,
  claimDeviceFor,
  clearPerUserState,
  collect,
  deviceOwner,
  keepDeviceFor,
  releaseDeviceFrom,
} from '../utils/deviceVault';
import { backUpNow, restoreFromCloud } from '../hooks/useCloudBackup';

/** The roster no longer stores passwords on the user object at all. */
export type SafeUser = User;

interface AuthContextType {
  user: SafeUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isManager: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  /** Read the account again. Pass what is already known to have changed, and the
   *  screen has it at once instead of after the server answers. */
  refreshUser: (known?: Partial<SafeUser>) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

/*
 * Which keys belong to the signed-in person, and what happens to them on
 * sign-in and sign-out, lives in utils/deviceVault.ts.
 *
 * This file used to DELETE them on sign-out and whenever a different account id
 * signed in. That is how upgrades cost sellers their progress: a release that
 * changed what an id looked like made the app think someone else had signed in,
 * and the real owner's flashcards, check-ins and streak were deleted on the
 * spot. They are put away under their owner now, and brought back when that
 * person signs in again. Re-exported so "Reset everything" in Settings, the one
 * deliberate wipe, keeps using the same single list.
 */
export { clearPerUserState };

/** Who the phone remembers, with their progress in place before a screen reads it. */
function openAs(): SafeUser | null {
  const known = backend.getCurrentUser();
  const id = known?.id ?? (backend.isDatabaseConfigured ? db.lastOneIn() : null);
  if (id) keepDeviceFor(id);
  return known;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  /*
   * Seeded during the first render, from the phone. Loading it in an effect
   * meant the route guards saw isAuthenticated: false on first paint and could
   * bounce a signed-in seller to /auth. With the database, this is who the phone
   * remembers, and the server is asked straight afterwards.
   */
  const [user, setUser] = useState<SafeUser | null>(openAs);
  /* Only somebody the phone does not know has to wait for the server. */
  const [isLoading, setIsLoading] = useState(backend.isDatabaseConfigured && !user);
  /** Bumped on every sign-in and sign-out, so a slow answer cannot undo a newer one. */
  const authGeneration = useRef(0);
  /** Somebody is typing their way in. Half a sign-in is not an answer to anything. */
  const signingIn = useRef(false);

  /** Ask the server who this is. "Could not ask" changes nothing on screen. */
  const recheck = useCallback(async (): Promise<db.SessionCheck['state']> => {
    if (signingIn.current) return 'unknown';
    const generation = authGeneration.current;
    const found = await db.checkSession();
    if (authGeneration.current !== generation || found.state === 'unknown') return 'unknown';
    const now = found.state === 'in' ? found.user : null;
    /* When the server has ended the session their progress is put away, so the
       next person on a shared tablet starts clean. Somebody who is let in already
       has theirs: openAs() saw to it, and moving it now would be behind the back
       of the screens that are holding it. */
    if (!now) {
      const had = db.lastOneIn() ?? deviceOwner();
      if (had) releaseDeviceFrom(had);
    } else if (!db.rememberedUser()) {
      // The app was closed half way through signing in, so nobody has asked for
      // their backup yet.
      await restoreFromCloud(now.id);
      if (authGeneration.current !== generation) return 'unknown';
    }
    db.rememberUser(now);
    // Same person, nothing changed: keep the object, so nothing re-renders.
    setUser((was) => (JSON.stringify(was) === JSON.stringify(now) ? was : now));
    return found.state;
  }, []);

  useEffect(() => {
    if (!backend.isDatabaseConfigured) return;
    let settled = false;
    let asking = false;

    const ask = async () => {
      if (settled || asking) return;
      asking = true;
      settled = (await recheck()) !== 'unknown';
      asking = false;
      setIsLoading(false);
    };

    /*
     * Never let a slow network hold the app on a blank loading screen. If the
     * session has not resolved in a few seconds, fall through to the sign-in
     * page, which is somewhere a person this phone does not know can act.
     */
    const giveUp = setTimeout(() => setIsLoading(false), 8000);
    void ask();

    // No answer the first time: ask again when there is a chance of one.
    const again = () => {
      if (document.visibilityState === 'visible') void ask();
    };
    window.addEventListener('online', again);
    document.addEventListener('visibilitychange', again);
    return () => {
      settled = true;
      clearTimeout(giveUp);
      window.removeEventListener('online', again);
      document.removeEventListener('visibilitychange', again);
    };
  }, [recheck]);

  /*
   * The app open twice on one phone. The other one signs out and the next seller
   * signs in, and this one still has the last seller on the screen and their
   * journal in memory, which one tap would write into the next seller's.
   */
  useEffect(() => {
    if (!backend.isDatabaseConfigured) return;
    const follow = (e: Event) => {
      const told = e instanceof StorageEvent && e.key === db.LS_SESSION_USER;
      if (!told && (e instanceof StorageEvent || document.visibilityState !== 'visible' || signingIn.current)) return;
      const now = db.rememberedUser();
      // On a full phone nobody is written down, and that is not a sign-out.
      if (!now && !told && deviceOwner() !== '') return;
      setUser((was) => {
        if ((was?.id ?? null) === (now?.id ?? null)) return was;
        authGeneration.current++;
        return now;
      });
    };
    window.addEventListener('storage', follow);
    document.addEventListener('visibilitychange', follow);
    return () => {
      window.removeEventListener('storage', follow);
      document.removeEventListener('visibilitychange', follow);
    };
  }, []);

  /*
   * `isLoading` means "we are still working out who is signed in", and every
   * route guard blocks on it. Signing in used to raise it too — which unmounted
   * the sign-in screen mid-request and remounted it empty, destroying the error
   * message it had just been handed along with both typed fields.
   *
   * A seller who mistyped their password saw a flicker and a blank form. No
   * message, ever, for any failure. AuthPage tracks its own in-flight state, so
   * this must not touch the global one.
   */
  const login = useCallback(async (username: string, password: string) => {
    authGeneration.current++;
    signingIn.current = true;
    let accepted = '';
    try {
      const result = await backend.login(username, password, (id) => {
        accepted = id;
        claimDeviceFor(id);
      });
      if (!result.success || !result.user) {
        if (accepted) releaseDeviceFrom(accepted);
        return { success: false, error: result.error };
      }
      // Bring back whatever this person had on this phone, then fill anything
      // still missing (new phone, reinstall) from their backup — before the
      // screens read storage, so they open on the restored figures.
      claimDeviceFor(result.user.id);
      await restoreFromCloud(result.user.id);
      if (backend.isDatabaseConfigured) db.rememberUser(result.user);
      setIsLoading(false);
      setUser(result.user);
      return { success: true };
    } finally {
      signingIn.current = false;
    }
  }, []);

  const logout = useCallback(() => {
    authGeneration.current++;
    const leaving = user?.id;
    if (leaving) {
      // Copied before it is put away, because the backup is sent afterwards.
      const progress = collect(BACKUP_KEYS);
      // The phone's copy goes into their own vault, so the next person on a
      // shared tablet starts clean, and nothing is deleted.
      releaseDeviceFrom(leaving);
      if (backend.isDatabaseConfigured) db.logout((as) => backUpNow(leaving, progress, as));
      else backend.logout();
    } else {
      backend.logout();
    }
    setUser(null);
  }, [user]);

  const refreshUser = useCallback(
    (known?: Partial<SafeUser>) => {
      if (!backend.isDatabaseConfigured) {
        setUser(backend.getCurrentUser());
        return;
      }
      if (user && known) {
        const next = { ...user, ...known };
        db.rememberUser(next);
        setUser(next);
      }
      void recheck();
    },
    [user, recheck]
  );

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      isAuthenticated: !!user,
      isAdmin: user?.role === 'admin',
      isManager: user?.role === 'manager' || user?.role === 'admin',
      isLoading,
      login,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}
