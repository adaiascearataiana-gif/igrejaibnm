import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import reactHooks from "eslint-plugin-react-hooks";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "public/sw.js"]),
  {
    plugins: { "react-hooks": reactHooks },
    rules: {
      // Imagens vêm do Supabase Storage/YouTube e o app é PWA offline — usamos <img> de propósito.
      "@next/next/no-img-element": "off",
      "react/no-unescaped-entities": "off",
      // Padrão legítimo aqui: hidratar estado a partir do localStorage/sessão depois de montar.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/preserve-manual-memoization": "off",
    },
  },
]);

export default eslintConfig;
