const form = document.getElementById(
  "spn-contact-form",
) as HTMLFormElement | null;
const statusBox = document.getElementById("spn-contact-status");
const submitBtn = document.getElementById(
  "spn-contact-submit",
) as HTMLButtonElement | null;

if (form && statusBox) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) {
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
    }
    statusBox.textContent = "Envoi de votre message en cours...";

    const formData = new FormData(form);
    const body = new URLSearchParams();
    for (const [key, value] of formData.entries()) {
      body.append(key, typeof value === "string" ? value : "");
    }

    try {
      const response = await fetch("/__forms.html", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body.toString(),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      form.reset();
      statusBox.textContent =
        "Merci, votre message a bien été transmis. Nous vous répondrons dans les meilleurs délais.";
    } catch {
      statusBox.textContent =
        "Impossible d'envoyer le message pour le moment. Veuillez réessayer ultérieurement.";
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
      }
    }
  });
}

export {};
