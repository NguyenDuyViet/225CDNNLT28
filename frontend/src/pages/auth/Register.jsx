import { useState } from "react";
import { useNavigate } from "react-router-dom";

import AuthForm from "../../components/forms/AuthForm.jsx";
import { useAsync } from "../../hooks/useAsync.js";
import { useAuth } from "../../hooks/useAuth.jsx";

export default function Register() {
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "candidate",
  });
  const { register } = useAuth();
  const navigate = useNavigate();
  const { execute, loading, error } = useAsync(register);

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await execute(form);
    navigate("/analyze", { replace: true });
  };

  return (
    <AuthForm
      mode="register"
      form={form}
      onChange={handleChange}
      onSubmit={handleSubmit}
      loading={loading}
      error={error}
    />
  );
}
