import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import AuthForm from "../../components/forms/AuthForm.jsx";
import { useAsync } from "../../hooks/useAsync.js";
import { useAuth } from "../../hooks/useAuth.jsx";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { execute, loading, error } = useAsync(login);

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await execute(form);
    navigate(location.state?.from?.pathname || "/analyze", { replace: true });
  };

  return (
    <AuthForm
      mode="login"
      form={form}
      onChange={handleChange}
      onSubmit={handleSubmit}
      loading={loading}
      error={error}
    />
  );
}
