import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import "../theme/Auth.css";

const AcceptInvite = () => {
  const { token } = useParams();
  const [status, setStatus] = useState("loading");
  const [invite, setInvite] = useState(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;

    const validateInvite = async () => {
      try {
        const response = await api.get(`/team/invite/${token}`);
        if (active) {
          setInvite(response.data);
          setStatus("ready");
        }
      } catch (requestError) {
        if (!active) return;
        const message = requestError.response?.data?.message;
        if (requestError.response?.status === 410) {
          setStatus("expired");
        } else if (requestError.response?.status === 409) {
          setStatus("accepted");
        } else {
          setError(message || "This invitation is invalid or unavailable.");
          setStatus("error");
        }
      }
    };

    validateInvite();
    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!invite.existingAccount) {
      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }
      if (new TextEncoder().encode(password).length > 72) {
        setError("Password must be no more than 72 bytes.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setStatus("submitting");
    try {
      const response = await api.post(
        `/team/invite/accept/${token}`,
        invite.existingAccount ? {} : { password },
      );
      setResult(response.data);
      setStatus("success");
    } catch (requestError) {
      const message = requestError.response?.data?.message;
      if (requestError.response?.status === 410) {
        setStatus("expired");
      } else if (requestError.response?.status === 409) {
        setStatus("accepted");
      } else {
        setError(
          message || "Unable to accept this invitation. Please try again.",
        );
        setStatus("ready");
      }
    }
  };

  return (
    <div className="auth-container">
      <section className="auth-card">
        {status === "loading" && (
          <p className="auth-text">Checking your invitation…</p>
        )}

        {status === "ready" && (
          <>
            <h2>Join your team</h2>
            <p className="auth-text">
              {invite.existingAccount
                ? "Accept this invitation as "
                : "Set a password for "}
              <strong>{invite.email}</strong>
              <br />
              Invited role: <strong>{invite.role}</strong>
            </p>
            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}
            <form onSubmit={handleSubmit}>
              {!invite.existingAccount && (
                <>
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Create password (at least 8 characters)"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={8}
                    required
                  />
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Confirm password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    minLength={8}
                    required
                  />
                </>
              )}
              <button className="auth-btn" type="submit">
                {invite.existingAccount
                  ? "Accept invitation"
                  : "Set password and accept"}
              </button>
            </form>
          </>
        )}

        {status === "submitting" && (
          <p className="auth-text">Accepting your invitation…</p>
        )}
        {status === "expired" && (
          <>
            <h2>Invitation expired</h2>
            <p className="auth-text">
              Ask your team administrator to send a new invitation.
            </p>
          </>
        )}
        {status === "accepted" && (
          <>
            <h2>Invitation already used</h2>
            <p className="auth-text">
              This invitation has already been accepted. You can{" "}
              <Link to="/login">log in</Link>.
            </p>
          </>
        )}
        {status === "error" && (
          <>
            <h2>Invitation unavailable</h2>
            <p className="auth-error" role="alert">
              {error}
            </p>
          </>
        )}
        {status === "success" && (
          <>
            <h2>Invitation accepted</h2>
            <p className="auth-text">{result?.message}</p>
            {result?.existingAccount && (
              <p className="auth-text">
                Use your existing password to log in; it has not been changed.
              </p>
            )}
            <Link className="auth-btn" to="/login">
              Continue to login
            </Link>
          </>
        )}
      </section>
    </div>
  );
};

export default AcceptInvite;
