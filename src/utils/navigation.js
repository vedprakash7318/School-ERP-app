import { useLocation, useNavigate } from 'react-router-dom';

/**
 * Returns a callback that navigates back to the exact previous screen
 * where the user entered from, falling back to `fallbackPath` only when
 * there is no prior in-app history entry.
 */
export const useSmartBack = (fallbackPath = '/') => {
  const navigate = useNavigate();
  const location = useLocation();

  return (overrideFallback, options = {}) => {
    const explicitFrom = location.state?.from;
    if (explicitFrom) {
      navigate(explicitFrom, options);
      return;
    }

    const historyIdx = window.history?.state?.idx;
    if (typeof historyIdx === 'number' && historyIdx > 0) {
      navigate(-1);
      return;
    }

    navigate(overrideFallback || fallbackPath, options);
  };
};
