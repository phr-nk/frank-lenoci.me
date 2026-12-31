import React from "react";
import { render, screen } from "@testing-library/react";
import App from "./App";

jest.mock("./components/Root/Root", () => () => <h1>Frank Lenoci</h1>);
jest.mock("./components/Project/ProjectPage", () => () => <h1>Project</h1>);
jest.mock("./components/404/404", () => () => <h1>Not Found</h1>);

test("renders the home page", () => {
  window.history.pushState({}, "Home", "/");
  render(<App />);
  expect(screen.getByText("Frank Lenoci")).toBeInTheDocument();
});
