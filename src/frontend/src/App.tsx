import HistoryPage from "@/pages/HistoryPage";
import QuizPage from "@/pages/QuizPage";
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

// Root route
const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

// Quiz route at /
const quizRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: QuizPage,
});

// History route at /history
const historyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/history",
  component: HistoryPage,
});

const routeTree = rootRoute.addChildren([quizRoute, historyRoute]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
