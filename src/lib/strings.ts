// Every piece of text the user sees lives here, not inside the screens.
export const STRINGS = {
  appName: "Garbage Admin",
  login: {
    title: "Staff login",
    email: "Email",
    password: "Password",
    submit: "Log in",
    submitting: "Logging in...",
    missingFields: "Enter your email and password.",
    invalid: "Wrong email or password.",
    networkError: "Could not reach the server. Try again.",
  },
  dashboard: {
    title: "Dashboard",
    signedInAs: (name: string, role: string) =>
      "Signed in as " + name + " (" + role + ")",
    accessDenied: "You do not have access to that page.",
    menuTitle: "Your pages",
  },
  logout: "Log out",
  placeholder: "This page is built in a later task.",
  nav: {
    "/dashboard": "Dashboard",
    "/customers": "Customers",
    "/areas": "Areas",
    "/bills": "Bills",
    "/payments": "Payments",
    "/finance": "Finance view",
    "/messages": "Messages",
    "/users": "Staff users",
  } as Record<string, string>,
};
