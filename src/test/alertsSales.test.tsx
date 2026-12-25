import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AlertsSalesSheet from "@/components/customer/AlertsSalesSheet";
import { homeRates } from "@/components/customer/home/HomeRateParts";
import { planError, planTime, saveSalePlans, loadSalePlans } from "@/lib/alertsSales";

beforeEach(()=>{ saveSalePlans([]); vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} }); });
afterEach(()=>{cleanup(); vi.unstubAllGlobals();});
describe("prototype sale planning",()=>{
  it("requires a positive payout",()=>{
    expect(planError("alert",50,0,"","",0)).toBe("Enter a minimum payout greater than zero.");
    expect(planError("alert",50,35050,"","",0)).toBeNull();
  });
  it("rejects invalid card amounts",()=>{
    expect(planError("alert",0,35050,"","",0)).toBe("Choose a valid card amount.");
  });
  it("requires an agent for a sale, not an alert",()=>{
    expect(planError("target",50,35050,"","2026-12-26T18:00",0)).toBe("Choose an agent.");
  });
  it("requires a future sale or expiry time in WAT",()=>{
    const now=Date.parse("2026-12-25T12:00:00Z");
    expect(planTime("2026-12-26T18:00")).toBe(Date.parse("2026-12-26T17:00:00Z"));
    expect(planError("timed",50,35050,"Agent Shera","2026-12-25T12:00",now)).toBe("Choose a future date and time in West Africa Time.");
    expect(planError("target",50,35050,"Agent Shera","2026-12-26T18:00",now)).toBeNull();
  });
  it("preserves the chosen card and amount and supports cancellation without trading",()=>{
    render(<AlertsSalesSheet rate={homeRates[0]} amount={50} onClose={()=>{}} />);
    expect(screen.getByText(/USD · Physical · \$50/)).toBeInTheDocument();
    fireEvent.change(screen.getByRole("spinbutton",{name:"Target payout"}),{target:{value:"40000"}});
    fireEvent.click(screen.getByRole("button",{name:"Set Price Alert"}));
    expect(screen.getByRole("status")).toHaveTextContent("Saved in this prototype session.");
    expect(loadSalePlans()[0]).toMatchObject({amount:50,target:40000,status:"waiting",agent:""});
    fireEvent.click(screen.getByRole("button",{name:"Cancel alert"}));
    expect(loadSalePlans()[0].status).toBe("cancelled");
  });
  it("prefills the chosen agent and never authorizes them by default",()=>{
    render(<AlertsSalesSheet rate={homeRates[0]} amount={50} agent="Justin Hardin" onClose={()=>{}} />);
    expect(screen.getByRole("combobox",{name:"Assigned agent"})).toHaveTextContent("Justin Hardin");
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked","false");
  });
});
