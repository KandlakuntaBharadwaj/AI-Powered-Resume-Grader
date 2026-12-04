import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const GOOGLE_GSI_SRC = 'https://accounts.google.com/gsi/client';
let initializedClientId = null;
let activeCredentialCallback = null;

const GoogleGLogo = () => (
  <svg
    className="google-g-icon"
    viewBox="0 0 24 24"
    width="18"
    height="18"
    aria-hidden="true"
  >
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

const GoogleAuthButton = ({
  label = 'Sign up with Google',
  mode = 'signup',
  disabled = false,
  onSuccess,
  onError,
}) => {
  const { loginWithGoogle } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [gisReady, setGisReady] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);

  const wrapperRef = useRef(null);
  const gisOverlayRef = useRef(null);
  const callbackRef = useRef(null);

  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  const isConfigured = Boolean(clientId) && !clientId.includes('your_google_client_id');

  // Keep latest credential handler synced so GIS callback always invokes active page state
  useEffect(() => {
    const handler = async (response) => {
      if (!response || !response.credential) {
        if (onError) {
          onError('Google authentication was cancelled or did not return credentials.');
        }
        return;
      }

      setGoogleLoading(true);
      if (onError) onError('');

      try {
        const res = await loginWithGoogle(response.credential);
        if (onSuccess) onSuccess(res);
      } catch (err) {
        const msg =
          (typeof err === 'object' && err?.message) ||
          (typeof err === 'string' && err) ||
          'Google authentication failed. Please try again.';
        if (onError) onError(msg);
      } finally {
        setGoogleLoading(false);
      }
    };

    callbackRef.current = handler;
    activeCredentialCallback = handler;
    return () => {
      if (activeCredentialCallback === handler) {
        activeCredentialCallback = null;
      }
    };
  }, [loginWithGoogle, onError, onSuccess]);

  useEffect(() => {
    if (!isConfigured) return;

    let cancelled = false;
    let resizeObserver = null;

    const renderGisOverlay = () => {
      if (cancelled || !window.google?.accounts?.id || !gisOverlayRef.current) return;

      try {
        if (initializedClientId !== clientId) {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: (resp) => activeCredentialCallback?.(resp),
            ux_mode: 'popup',
            auto_select: false,
            cancel_on_tap_outside: true,
          });
          initializedClientId = clientId;
        }

        const containerWidth = wrapperRef.current?.offsetWidth || 380;
        const buttonWidth = Math.min(400, Math.max(220, containerWidth));

        gisOverlayRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(gisOverlayRef.current, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          text: mode === 'signup' ? 'signup_with' : 'signin_with',
          shape: 'rectangular',
          width: buttonWidth,
        });

        setGisReady(true);
        setScriptFailed(false);
      } catch (err) {
        console.error('Google GIS init error:', err);
        setScriptFailed(true);
      }
    };

    const ensureScriptAndInit = () => {
      if (window.google?.accounts?.id) {
        renderGisOverlay();
        return;
      }

      let scriptEl = document.querySelector(`script[src="${GOOGLE_GSI_SRC}"]`);
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.src = GOOGLE_GSI_SRC;
        scriptEl.async = true;
        scriptEl.defer = true;
        document.head.appendChild(scriptEl);
      }

      const handleLoad = () => {
        if (!cancelled) renderGisOverlay();
      };
      const handleScriptError = () => {
        if (!cancelled) setScriptFailed(true);
      };

      scriptEl.addEventListener('load', handleLoad);
      scriptEl.addEventListener('error', handleScriptError);

      // Fallback poll in case script loaded just before listener attached
      const pollId = window.setInterval(() => {
        if (window.google?.accounts?.id) {
          window.clearInterval(pollId);
          renderGisOverlay();
        }
      }, 250);
      const timeoutId = window.setTimeout(() => {
        window.clearInterval(pollId);
        if (!window.google?.accounts?.id && !cancelled) {
          setScriptFailed(true);
        }
      }, 8000);

      return () => {
        scriptEl.removeEventListener('load', handleLoad);
        scriptEl.removeEventListener('error', handleScriptError);
        window.clearInterval(pollId);
        window.clearTimeout(timeoutId);
      };
    };

    const cleanupScript = ensureScriptAndInit();

    if (typeof ResizeObserver !== 'undefined' && wrapperRef.current) {
      resizeObserver = new ResizeObserver(() => {
        if (window.google?.accounts?.id && gisOverlayRef.current) {
          const w = wrapperRef.current?.offsetWidth || 380;
          const buttonWidth = Math.min(400, Math.max(220, w));
          gisOverlayRef.current.innerHTML = '';
          window.google.accounts.id.renderButton(gisOverlayRef.current, {
            type: 'standard',
            theme: 'filled_black',
            size: 'large',
            text: mode === 'signup' ? 'signup_with' : 'signin_with',
            shape: 'rectangular',
            width: buttonWidth,
          });
        }
      });
      resizeObserver.observe(wrapperRef.current);
    }

    return () => {
      cancelled = true;
      if (cleanupScript) cleanupScript();
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [clientId, isConfigured, mode]);

  const isBusy = disabled || googleLoading;

  const handleFallbackClick = () => {
    if (isBusy) return;

    if (!isConfigured) {
      if (onError) {
        onError('Google Sign-In is not configured yet (missing VITE_GOOGLE_CLIENT_ID). Please use email & password or configure your Google Client ID.');
      }
      return;
    }

    if (scriptFailed || !window.google?.accounts?.id) {
      if (onError) {
        onError('Unable to reach Google authentication services. Please check your internet connection or use email & password.');
      }
      return;
    }

    try {
      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed?.() || notification.isSkippedMoment?.()) {
          if (onError) {
            onError('Google popup could not be opened here. Please allow popups or click directly on the Google button.');
          }
        }
      });
    } catch {
      if (onError) {
        onError('Could not launch Google authentication. Please try again.');
      }
    }
  };

  return (
    <div
      ref={wrapperRef}
      className={`google-btn-wrapper ${isBusy ? 'is-busy' : ''}`}
    >
      <button
        type="button"
        className="btn-google-auth"
        onClick={handleFallbackClick}
        disabled={isBusy}
        aria-label={label}
      >
        {googleLoading ? (
          <>
            <span className="google-spinner" aria-hidden="true"></span>
            <span>Connecting with Google...</span>
          </>
        ) : (
          <>
            <GoogleGLogo />
            <span>{label}</span>
          </>
        )}
      </button>

      {/* Transparent official Google Identity Services button overlay for reliable popup ID token */}
      {isConfigured && !isBusy && (
        <div
          ref={gisOverlayRef}
          className={`google-gis-overlay ${gisReady ? 'is-ready' : ''}`}
          aria-hidden="true"
        />
      )}
    </div>
  );
};

export default GoogleAuthButton;
