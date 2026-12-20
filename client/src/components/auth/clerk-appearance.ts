export const clerkAppearance = {
  variables: {
    fontFamily: '"Inter Variable", Inter, sans-serif',
    colorPrimary: "var(--olive)",
    colorBackground: "var(--paper)",
    colorForeground: "var(--ink)",
    colorMutedForeground: "var(--ink-soft)",
    colorDanger: "var(--seal)",
    colorInputBackground: "var(--paper)",
    colorInputText: "var(--ink)",
    borderRadius: "0.125rem",
  },
  layout: {
    socialButtonsPlacement: "top",
    socialButtonsVariant: "blockButton",
  },
  elements: {
    rootBox: "w-full max-w-full",
    cardBox: "w-full max-w-full shadow-none",
    card: "bg-transparent shadow-none p-0 border-0",
    header: "hidden",
    socialButtonsBlockButton: "min-h-11 rounded-none border border-input text-ink",
    formButtonPrimary: "min-h-11 rounded-none bg-olive text-primary-foreground shadow-none",
    formFieldInput: "min-h-11 rounded-none bg-paper border-input",
    footer: "bg-transparent shadow-none",
    footerActionLink: "text-olive",
  },
} as const;
