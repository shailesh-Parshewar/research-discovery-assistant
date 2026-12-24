"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { ColorModeProvider, type ColorModeProviderProps } from "./color-mode";

import {
  ChakraProvider,
  createSystem,
  defaultConfig,
  defineConfig,
  defineRecipe,
  defineSlotRecipe,
} from "@chakra-ui/react";

import { cardAnatomy } from "@chakra-ui/react/anatomy";

const config = defineConfig({
  globalCss: {
    "html, body": {
      margin: 0,
      minHeight: "100%",
      fontFamily: "body",
      bg: "bg.canvas",
      color: "fg.default",
    },
    body: {
      minWidth: "320px",
    },
    "*": {
      boxSizing: "border-box",
    },
  },

  theme: {
    // --------------------------------
    // 1. DESIGN TOKENS
    // --------------------------------

    tokens: {
      colors: {
        brand: {
          50: { value: "#EFF4F7" },
          100: { value: "#DFE9F0" },
          200: { value: "#C4D4E1" },
          300: { value: "#A4BDCE" },
          400: { value: "#809FB8" },
          500: { value: "#5D819D" },
          600: { value: "#426782" },
          700: { value: "#304E67" },
          800: { value: "#1D344C" },
          900: { value: "#172A3E" },
          950: { value: "#101D2C" },
        },

        accent: {
          50: { value: "#F0F7F2" },
          100: { value: "#E3EFE7" },
          200: { value: "#C6DECE" },
          300: { value: "#A4C9B2" },
          400: { value: "#82B497" },
          500: { value: "#689E7E" },
          600: { value: "#548C72" },
          700: { value: "#3F7259" },
          800: { value: "#315A47" },
          900: { value: "#234334" },
        },

        slate: {
          50: { value: "#F8FAFC" },
          100: { value: "#EDF2F7" },
          200: { value: "#DCE4EC" },
          300: { value: "#C5D0DC" },
          400: { value: "#9AA9BA" },
          500: { value: "#718096" },
          600: { value: "#566579" },
          700: { value: "#405065" },
          800: { value: "#2E3D51" },
          900: { value: "#263548" },
          950: { value: "#182536" },
        },

        success: {
          50: { value: "#EAF5EE" },
          100: { value: "#D4EBDD" },
          500: { value: "#39805B" },
          600: { value: "#2F6C4C" },
          700: { value: "#24583D" },
        },

        warning: {
          50: { value: "#FFF7E8" },
          100: { value: "#FCEBCB" },
          500: { value: "#B77936" },
          600: { value: "#965F28" },
        },

        danger: {
          50: { value: "#FEF0F0" },
          100: { value: "#FBDDDD" },
          500: { value: "#C45353" },
          600: { value: "#A83F3F" },
        },

        info: {
          50: { value: "#EEF5FA" },
          100: { value: "#DCEAF5" },
          500: { value: "#477B9F" },
          600: { value: "#356581" },
        },
      },

      fonts: {
        heading: {
          value: "Inter, ui-sans-serif, system-ui, sans-serif",
        },
        body: {
          value: "Inter, ui-sans-serif, system-ui, sans-serif",
        },
        mono: {
          value: "JetBrains Mono, monospace",
        },
      },

      radii: {
        control: { value: "6px" },
        card: { value: "9px" },
        panel: { value: "12px" },
      },

      shadows: {
        card: {
          value: "0 1px 3px rgba(26, 45, 65, 0.05)",
        },
        elevated: {
          value: "0 8px 24px rgba(26, 45, 65, 0.10)",
        },
      },
    },

    // --------------------------------
    // 2. SEMANTIC TOKENS
    // --------------------------------

    semanticTokens: {
      colors: {
        bg: {
          canvas: {
            value: {
              base: "{colors.slate.50}",
              _dark: "{colors.brand.950}",
            },
          },
          panel: {
            value: {
              base: "#FFFFFF",
              _dark: "{colors.brand.900}",
            },
          },
          subtle: {
            value: {
              base: "{colors.slate.100}",
              _dark: "{colors.brand.800}",
            },
          },
          sidebar: {
            value: {
              base: "{colors.brand.900}",
              _dark: "#101923",
            },
          },
        },

        fg: {
          default: {
            value: {
              base: "{colors.slate.900}",
              _dark: "{colors.slate.50}",
            },
          },
          muted: {
            value: {
              base: "{colors.slate.500}",
              _dark: "{colors.slate.300}",
            },
          },
          subtle: {
            value: {
              base: "{colors.slate.400}",
              _dark: "{colors.slate.400}",
            },
          },
          inverse: {
            value: {
              base: "#FFFFFF",
              _dark: "{colors.brand.950}",
            },
          },
        },

        border: {
          DEFAULT: {
            value: {
              base: "{colors.slate.200}",
              _dark: "{colors.slate.700}",
            },
          },
          subtle: {
            value: {
              base: "{colors.slate.100}",
              _dark: "{colors.slate.800}",
            },
          },
          emphasized: {
            value: {
              base: "{colors.slate.300}",
              _dark: "{colors.slate.600}",
            },
          },
          hover: {
            value: {
              base: "{colors.accent.500}",
              _dark: "{colors.accent.400}",
            },
          },
        },

        primary: {
          value: {
            base: "{colors.brand.800}",
            _dark: "{colors.brand.300}",
          },
        },

        accent: {
          DEFAULT: {
            value: {
              base: "{colors.accent.600}",
              _dark: "{colors.accent.400}",
            },
          },
          subtle: {
            value: {
              base: "{colors.accent.50}",
              _dark: "rgba(104, 158, 126, 0.16)",
            },
          },
          muted: {
            value: {
              base: "{colors.accent.100}",
              _dark: "rgba(104, 158, 126, 0.24)",
            },
          },
        },

        success: {
          value: {
            base: "{colors.success.500}",
            _dark: "#82C99C",
          },
        },

        warning: {
          DEFAULT: {
            value: {
              base: "{colors.warning.500}",
              _dark: "#E7B66E",
            },
          },
          subtle: {
            value: {
              base: "{colors.warning.50}",
              _dark: "rgba(183, 121, 54, 0.16)",
            },
          },
        },

        danger: {
          value: {
            base: "{colors.danger.500}",
            _dark: "#EF8585",
          },
        },

        info: {
          DEFAULT: {
            value: {
              base: "{colors.info.500}",
              _dark: "#8BB9D8",
            },
          },
          subtle: {
            value: {
              base: "{colors.info.50}",
              _dark: "rgba(71, 123, 159, 0.16)",
            },
          },
        },
      },
    },

    // --------------------------------
    // 3. COMPONENT RECIPES
    // --------------------------------

    recipes: {
      button: defineRecipe({
        base: {
          fontWeight: "600",
          borderRadius: "control",
          transition: "background 150ms ease",
          cursor: "pointer",
          _disabled: {
            opacity: 0.5,
            cursor: "not-allowed",
          },
          _focusVisible: {
            outline: "2px solid",
            outlineColor: "accent",
            outlineOffset: "2px",
          },
        },

        variants: {
          variant: {
            solid: {
              bg: "primary",
              color: "fg.inverse",
              _hover: {
                opacity: 0.9,
              },
            },
            outline: {
              bg: "bg.panel",
              color: "fg.default",
              border: "1px solid",
              borderColor: "border",
              _hover: {
                bg: "bg.subtle",
              },
            },
            ghost: {
              bg: "transparent",
              color: "fg.muted",
              _hover: {
                bg: "bg.subtle",
                color: "fg.default",
              },
            },
            success: {
              bg: "accent",
              color: "white",
              _hover: {
                opacity: 0.9,
              },
            },
            danger: {
              bg: "danger",
              color: "white",
              _hover: {
                opacity: 0.9,
              },
            },
          },

          size: {
            sm: {
              h: "32px",
              px: "3",
              fontSize: "xs",
            },
            md: {
              h: "38px",
              px: "4",
              fontSize: "sm",
            },
            lg: {
              h: "44px",
              px: "5",
              fontSize: "sm",
            },
          },
        },

        defaultVariants: {
          variant: "solid",
          size: "md",
        },
      }),

      input: defineRecipe({
        base: {
          bg: "bg.panel",
          color: "fg.default",
          border: "1px solid",
          borderColor: "border",
          borderRadius: "control",
          transition: "all 150ms ease",

          _placeholder: {
            color: "fg.subtle",
          },

          _focus: {
            borderColor: "accent",
            boxShadow: "0 0 0 1px token(colors.accent)",
          },

          _disabled: {
            opacity: 0.6,
            cursor: "not-allowed",
          },
        },

        variants: {
          size: {
            sm: {
              h: "32px",
              px: "3",
              fontSize: "xs",
            },
            md: {
              h: "38px",
              px: "3",
              fontSize: "sm",
            },
            lg: {
              h: "44px",
              px: "4",
              fontSize: "sm",
            },
          },
        },

        defaultVariants: {
          size: "md",
        },
      }),

      badge: defineRecipe({
        base: {
          display: "inline-flex",
          alignItems: "center",
          borderRadius: "control",
          fontWeight: "600",
          fontSize: "xs",
          px: "2",
          py: "1",
        },

        variants: {
          variant: {
            success: {
              bg: "colors.success.50",
              color: "colors.success.700",
            },
            warning: {
              bg: "colors.warning.50",
              color: "colors.warning.600",
            },
            danger: {
              bg: "colors.danger.50",
              color: "colors.danger.600",
            },
            info: {
              bg: "colors.info.50",
              color: "colors.info.600",
            },
            neutral: {
              bg: "bg.subtle",
              color: "fg.muted",
            },
          },
        },

        defaultVariants: {
          variant: "neutral",
        },
      }),
    },

    // --------------------------------
    // 4. CARD SLOT RECIPE
    // --------------------------------

    slotRecipes: {
      card: defineSlotRecipe({
        slots: cardAnatomy.keys(),

        base: {
          root: {
            bg: "bg.panel",
            border: "1px solid",
            borderColor: "border",
            borderRadius: "card",
            boxShadow: "card",
            overflow: "hidden",
          },
          header: {
            px: "4",
            pt: "4",
            pb: "2",
          },
          body: {
            px: "4",
            py: "3",
          },
          footer: {
            px: "4",
            pt: "2",
            pb: "4",
          },
        },

        variants: {
          variant: {
            outline: {
              root: {
                boxShadow: "none",
              },
            },
            elevated: {
              root: {
                boxShadow: "elevated",
              },
            },
            subtle: {
              root: {
                bg: "bg.subtle",
                borderColor: "transparent",
                boxShadow: "none",
              },
            },
          },
        },

        defaultVariants: {
          variant: "outline",
        },
      }),
    },

    // --------------------------------
    // 5. REUSABLE LAYER STYLES
    // --------------------------------

    layerStyles: {
      surface: {
        bg: "bg.panel",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "border",
        borderRadius: "card",
        boxShadow: "card",
      },

      sidebarItem: {
        display: "flex",
        alignItems: "center",
        gap: "3",
        px: "3",
        py: "2",
        borderRadius: "control",
        color: "whiteAlpha.800",
        transition: "background 150ms ease",

        _hover: {
          bg: "whiteAlpha.100",
          color: "white",
        },
      },

      sidebarItemActive: {
        bg: "whiteAlpha.200",
        color: "white",
        fontWeight: "600",
      },
    },
  },
});

export const appThemeSystem = createSystem(defaultConfig, config);

export function Provider(props: ColorModeProviderProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ChakraProvider value={appThemeSystem}>
        <ColorModeProvider {...props} />
      </ChakraProvider>
    </QueryClientProvider>
  );
}
