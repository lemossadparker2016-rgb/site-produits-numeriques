interface ThemePreviewPayload {
  type: "spn:theme-preview";
  theme: {
    colors?: {
      background?: string;
      surface?: string;
      text?: string;
      mutedText?: string;
      primary?: string;
      primaryText?: string;
      accent?: string;
      border?: string;
    };
  };
}

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

window.addEventListener("message", (event) => {
  if (event.origin !== window.location.origin) {
    return;
  }
  const payload = event.data as Partial<ThemePreviewPayload> | null;
  if (
    !payload ||
    payload.type !== "spn:theme-preview" ||
    !payload.theme?.colors
  ) {
    return;
  }

  const root = document.documentElement.style;
  const { colors } = payload.theme;
  const map: Array<[string | undefined, string]> = [
    [colors.background, "--color-bg"],
    [colors.surface, "--color-surface"],
    [colors.text, "--color-text"],
    [colors.mutedText, "--color-muted-text"],
    [colors.primary, "--color-primary"],
    [colors.primaryText, "--color-primary-text"],
    [colors.accent, "--color-accent"],
    [colors.border, "--color-border"],
  ];

  for (const [val, cssVar] of map) {
    if (val && HEX_COLOR_REGEX.test(val)) {
      root.setProperty(cssVar, val);
    }
  }
});
