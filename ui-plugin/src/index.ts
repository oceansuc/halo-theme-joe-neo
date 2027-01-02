import { definePlugin } from "@halo-dev/ui-shared";
import AuthorWeather from "./AuthorWeather.vue";
import ThemeStudio from "./ThemeStudio.vue";

export default definePlugin({
  // Theme providers can contribute Console routes and components. The native FormKit
  // schema remains the source of truth for the full settings inventory.
  components: {
    JoeNeoAuthorWeather: AuthorWeather,
  },
  routes: [
    {
      parentName: "ThemeRoot",
      route: {
        path: "/joe-neo-studio",
        name: "JoeNeoStudio",
        component: ThemeStudio,
        meta: {
          title: "Joe Neo 工作台",
          permissions: ["system:themes:manage"],
          menu: {
            name: "Joe Neo 工作台",
            group: "interface",
            priority: 5,
          },
        },
      },
    },
  ],
});
