import { defineConfig } from "vite";
export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "catalog", test: /catalog\.json/ },
            { name: "practice", test: /(bank|recall)\.json/ },
          ],
        },
      },
    },
  },
});
