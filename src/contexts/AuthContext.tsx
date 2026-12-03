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
import type { User } from '../backend/types';
import { claimDeviceFor, clearPerUserState, releaseDeviceFrom } from '../utils/deviceVault';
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
  refreshUser: () => void;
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

export function AuthProvider({ children }: { children: ReactNode }) {
  /*
   * Roster path: localStorage is synchronous, so seed during the first render.
   * Loading it in an effect meant the route guards saw isAuthenticated: false
   * on first paint and could bounce a signed-in seller to /auth.
   *
   * Database path: the session has to be fetched, so start empty and resolve
   * below. isLoading keeps the guards from redirecting while that is in flight.
   */
  const [user, setUser] = useState<SafeUser | null>(() =>
    backend.isDatabaseConfigured ? null : backend.getCurrentUser()
  );
  const [isLoading, setIsLoading] = useState(backend.isDatabaseConfigured);
  /** Bumped on every sign-in and sign-out, so a slow sign-out cannot end a newer session. */
  const authGeneration = useRef(0);

  useEffect(() => {
    if (!backend.isDatabaseConfigured) return;
    let cancelled = false;

    /*
     * Never let a slow network hold the app on a blank loading screen. If the
     * session has not resolved in a few seconds — patchy signal in the street,
     * or a free-tier database waking up — fall through to the sign-in page,
     * which is somewhere the seller can actually act.
     */
    const giveUp = setTimeout(() => {
      if (!cancelled) setIsLoading(false);
    }, 8000);

    const settle = (u: SafeUser | null) => {
      if (cancelled) return;
      clearTimeout(giveUp);
      setUser(u);
      setIsLoading(false);
    };

    backend
      .getCurrentUserAsync()
      .then(settle)
      .catch(() => settle(null));

    return () => {
      cancelled = true;
      clearTimeout(giveUp);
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
    const result = await backend.login(username, password);
    if (result.success && result.user) {
      // Bring back whatever this person had on this phone, then fill anything
      // still missing (new phone, reinstall) from their backup — before the
      // screens read storage, so they open on the restored figures.
      claimDeviceFor(result.user.id);
      await restoreFromCloud(result.user.id);
      setUser(result.user);
      return { success: true };
    }
    return { success: false, error: result.error };
  }, []);


  const logout = useCallback(() => {
    const leaving = user?.id;
    if (!leaving) {
      backend.logout();
      setUser(null);
      return;
    }
    // Back up while the session can still write, then sign out. The phone's
    // copy is put away under its owner first, so the screen clears at once and
    // the next person on a shared tablet starts clean — but nothing is deleted.
    const pending = Promise.race([
      backUpNow(leaving),
      new Promise((r) => setTimeout(r, 4000)), // no signal: sign out anyway
    ]);
    releaseDeviceFrom(leaving);
    setUser(null);
    const generation = ++authGeneration.current;
    void pending.finally(() => {
      // If somebody signed in while that was in flight, the sign-out would end
      // THEIR session. Only finish it if nothing has happened since.
      if (authGeneration.current === generation) backend.logout();
    });
  }, [user]);

  const refreshUser = useCallback(() => {
    void backend.getCurrentUserAsync().then(setUser);
  }, []);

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
