import { render, screen } from "@testing-library/react-native";
import React from "react";

import App from "../App";

describe("App", () => {
  it("shows the Proyéctate splash and then the welcome screen", async () => {
    render(<App />);
    expect(await screen.findByText("Conectando talento y proyectos")).toBeTruthy();

    expect(
      await screen.findByText(/Tu idea puede/i, {}, { timeout: 4000 }),
    ).toBeTruthy();
    expect(screen.getByText("Comenzar")).toBeTruthy();
    expect(screen.getByText("Iniciar sesión")).toBeTruthy();
  });
});
