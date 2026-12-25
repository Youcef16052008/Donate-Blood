import { route } from "@/server/http";
import { listCentres } from "@/server/orgs";

export const GET = route(async () => ({ centres: await listCentres() }));
