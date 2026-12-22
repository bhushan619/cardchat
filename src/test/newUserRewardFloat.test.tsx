import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, expect, it } from "vitest";
import NewUserRewardFloat from "@/components/customer/NewUserRewardFloat";
function Address() { const l = useLocation(); return <output aria-label="Address">{l.pathname}{l.search}</output>; }
afterEach(cleanup);
it("opens and closes the bonus over Home without losing its selections", () => {
  render(<MemoryRouter initialEntries={["/customer/home-v2?period=7D"]}><NewUserRewardFloat /><Address /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "New User Reward" }));
  expect(screen.getByRole("dialog", { name: "7-Day Welcome Bonus" })).toBeInTheDocument();
  expect(screen.getByLabelText("Address")).toHaveTextContent("/customer/home-v2?period=7D");
  fireEvent.click(screen.getByRole("button", { name: /^Close$/ }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByLabelText("Address")).toHaveTextContent("/customer/home-v2?period=7D");
});
it("retains conversation return navigation outside Home", () => {
  render(<MemoryRouter initialEntries={["/customer/chat?version=v2&conversation=1"]}><NewUserRewardFloat /></MemoryRouter>);
  expect(screen.getByRole("link", { name: "New User Reward" })).toHaveAttribute("href", expect.stringContaining("returnTo=%2Fcustomer%2Fchat%3Fversion%3Dv2%26conversation%3D1"));
});