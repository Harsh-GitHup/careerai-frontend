import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

function googleIdentityScriptPlugin(clientId: string): Plugin {
  return {
    name: "careerai-google-identity-script",
    transformIndexHtml(html) {
      if (!clientId) return html;
      return html.replace(
        "</head>",
        '    <script src="https://accounts.google.com/gsi/client" async defer></script>\n  </head>',
      );
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const googleClientId = env.VITE_GOOGLE_CLIENT_ID?.trim() ?? "";

  return {
    plugins: [
      react(),
      tailwindcss(),
      googleIdentityScriptPlugin(googleClientId),
    ],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules/pdfjs-dist")) return "pdfjs";
            if (id.includes("node_modules/lucide-react")) return "icons";
            if (
              id.includes("node_modules/react/") ||
              id.includes("node_modules/react-dom/")
            ) {
              return "react-vendor";
            }
            return undefined;
          },
        },
      },
    },
    server: {
      port: 5173,
      strictPort: false,
      proxy: {
        "/api": {
          target: "http://127.0.0.1:8000",
          changeOrigin: true,
        },
        "/media": {
          target: "http://127.0.0.1:8000",
          changeOrigin: true,
        },
      },
    },
  };
});
