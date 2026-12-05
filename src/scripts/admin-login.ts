const form = document.getElementById(
  "admin-login-form",
) as HTMLFormElement | null;
const emailInput = document.getElementById(
  "login-email",
) as HTMLInputElement | null;
const passwordInput = document.getElementById(
  "login-password",
) as HTMLInputElement | null;
const errorBox = document.getElementById("login-error");
const submitBtn = document.getElementById(
  "login-submit",
) as HTMLButtonElement | null;

if (form && emailInput && passwordInput && errorBox) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorBox.textContent = "";
    errorBox.classList.add("hidden");
    if (submitBtn) submitBtn.disabled = true;

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: emailInput.value.trim(),
          password: passwordInput.value,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
      };
      if (!response.ok) {
        errorBox.textContent =
          data.message || "Échec de connexion administrateur.";
        errorBox.classList.remove("hidden");
        return;
      }
      window.location.assign("/admin");
    } catch {
      errorBox.textContent = "Erreur réseau lors de la connexion.";
      errorBox.classList.remove("hidden");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

export {};
