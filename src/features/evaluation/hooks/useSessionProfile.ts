/**
 * NutriScan — useSessionProfile Hook
 *
 * Manages session-only health profile selection.
 * Profile is stored only in component memory — never persisted.
 * When the session ends, the profile resets to 'general'.
 *
 * Medical-condition selections MUST remain session-only per spec.
 */
import { useState, useCallback } from 'react';
import type { HealthProfile } from '../../../engine/types';

interface UseSessionProfileResult {
  activeProfile: HealthProfile;
  setProfile: (profile: HealthProfile) => void;
  resetProfile: () => void;
}

export function useSessionProfile(): UseSessionProfileResult {
  const [activeProfile, setActiveProfile] = useState<HealthProfile>('general');

  const setProfile = useCallback((profile: HealthProfile) => {
    setActiveProfile(profile);
  }, []);

  const resetProfile = useCallback(() => {
    setActiveProfile('general');
  }, []);

  return { activeProfile, setProfile, resetProfile };
}
