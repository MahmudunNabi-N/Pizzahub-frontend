export function cn(...values: Array<string | false | null | undefined>) { return values.filter(Boolean).join(" "); }
export function money(value: number, currency = "BDT") { return new Intl.NumberFormat("en-BD", { style: "currency", currency: currency.toUpperCase(), maximumFractionDigits: 0 }).format(value); }
export function initials(name?: string) { return (name || "PizzaHub").split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase(); }
