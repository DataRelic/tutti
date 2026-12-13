import { defineConfig } from "vite"

// Keep the engine cacheable when a model or a camera cue changes.
// Only the accelerated renderer requests these two modules.
export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            { name: "three-core", test: /[/\\]three[/\\]build[/\\]three\.core\.js$/ },
            { name: "three-webgl", test: /[/\\]three[/\\]build[/\\]three\.module\.js$/ },
          ],
        },
      },
    },
  },
})
