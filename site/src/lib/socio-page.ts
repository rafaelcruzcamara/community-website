export function formatBrazilianPhone(raw: string): string {
  let digits = raw.replace(/\D/g, "").slice(0, 11);
  digits = digits.replace(/^(\d{2})(\d)/, "($1) $2");
  digits = digits.replace(/(\d)(\d{4})$/, "$1-$2");
  return digits;
}

export function initializeSocioPage() {
  const copyButton =
    document.querySelector<HTMLButtonElement>("[data-copy-pix]");
  const pixKeyElement = document.getElementById("pixKey");
  const statusElement =
    document.querySelector<HTMLElement>("[data-pix-status]");

  if (copyButton && pixKeyElement) {
    let resetTimer: ReturnType<typeof setTimeout> | undefined;
    const labelSpan =
      copyButton.querySelector<HTMLElement>("[data-copy-label]");
    const defaultLabel = labelSpan?.textContent ?? "Copiar Chave";

    copyButton.addEventListener("click", async () => {
      const pixKey = pixKeyElement.textContent?.trim();
      clearTimeout(resetTimer);

      if (!pixKey || !navigator.clipboard?.writeText) {
        if (statusElement) {
          statusElement.textContent =
            "Não foi possível copiar automaticamente. Copie a chave CNPJ manualmente.";
        }
        return;
      }

      try {
        await navigator.clipboard.writeText(pixKey);
        if (labelSpan) labelSpan.textContent = "Chave copiada!";
        copyButton.dataset.copied = "true";
        if (statusElement) {
          statusElement.textContent =
            "Chave PIX copiada para a área de transferência.";
        }
        resetTimer = setTimeout(() => {
          if (labelSpan) labelSpan.textContent = defaultLabel;
          delete copyButton.dataset.copied;
          if (statusElement) statusElement.textContent = "";
        }, 3000);
      } catch {
        if (statusElement) {
          statusElement.textContent =
            "Não foi possível copiar automaticamente. Copie a chave CNPJ manualmente.";
        }
      }
    });
  }

  const phoneInput = document.getElementById(
    "whatsapp",
  ) as HTMLInputElement | null;
  if (phoneInput) {
    phoneInput.addEventListener("input", () => {
      phoneInput.value = formatBrazilianPhone(phoneInput.value);
    });
  }

  const form = document.querySelector<HTMLFormElement>("[data-benfeitor-form]");
  const submitButton = form?.querySelector<HTMLButtonElement>(
    "[data-submit-benfeitor]",
  );
  if (form && submitButton) {
    form.addEventListener("submit", () => {
      submitButton.disabled = true;
      submitButton.textContent = "Enviando cadastro...";
    });
  }
}
