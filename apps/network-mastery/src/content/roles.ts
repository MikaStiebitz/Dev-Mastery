import { l } from "./l";

/**
 * What stands under a device in the network diagrams: who uses it or what it is for. One text per
 * role, so a department has the same name in every lab. Addresses, VLANs and host names stay strings.
 */
export const ROLE = {
    sales: l("Sales", "Vertrieb", "department of a company"),
    tech: l("Tech", "Technik", "department of a company"),
    office: l("Office", "Büro", "the office as a place in the network"),
    guests: l("Guests", "Gäste", "network for visitors"),
    branch: l("Branch", "Filiale", "branch office of a company"),
    admin: l("Admin PC", "Admin-PC", "the administrator's computer"),
    web: l("Web", "Web", "short name of a web server"),
    dmzWeb: l("DMZ web", "DMZ-Web", "short name of a web server in the DMZ"),
    fileServer: l("File server", "Dateiserver", "label under a server"),
    hqServer: l("HQ server", "HQ-Server", "server at the head office"),
    gateway: l("Gateway", "Gateway", "router that leads out of the network"),
    core: l("Core", "Core", "the core switch of a network"),
    provider: l("Provider", "Provider", "internet provider"),
    internet: l("Internet", "Internet", "label under a server on the internet"),
};
