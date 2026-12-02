export const TARGETS_BY_SURFACE = {
  // cloudflare-workers joined the list 2026-09-29: sailor-docs moved off Fly
  // to an OpenNext-on-Workers deploy (deploy-sailor-docs.yml) — see
  // docs/ops/nebutra/2026-09-29-fly-machine-shrink.md. The shared frontend
  // default stays "fly"; this only makes "cloudflare-workers" a legal
  // override for services that ship that way (sailor-docs today).
  frontend: ["vercel", "standalone", "cloudflare-pages", "cloudflare-workers", "railway", "fly"],
  edgeGateway: [
    "cloudflare-workers",
    "vercel-functions",
    "ecs-docker",
    "k8s",
    "aws",
    "gcp",
    "railway",
    "fly",
  ],
  originBackend: ["ecs-docker", "k8s", "aws", "gcp", "railway", "fly"],
} as const;

export type DeploySurface = keyof typeof TARGETS_BY_SURFACE;
export type FrontendDeployTarget = (typeof TARGETS_BY_SURFACE.frontend)[number];
export type EdgeGatewayDeployTarget = (typeof TARGETS_BY_SURFACE.edgeGateway)[number];
export type OriginBackendDeployTarget = (typeof TARGETS_BY_SURFACE.originBackend)[number];
export type DeployTarget =
  | FrontendDeployTarget
  | EdgeGatewayDeployTarget
  | OriginBackendDeployTarget;

export const DEPLOYABLE_SERVICES = [
  "web",
  "landing",
  "auth",
  "idp",
  "admin",
  "design",
  "studio",
  "sailor-docs",
  "router",
  "forge",
  "kcq",
  "kcq-docs",
  "gateway",
  "python-ai",
] as const;

export type DeployableService = (typeof DEPLOYABLE_SERVICES)[number];

const SERVICE_SURFACES = {
  web: "frontend",
  landing: "frontend",
  auth: "frontend",
  idp: "frontend",
  // Internal control plane. A frontend by shape, but it never goes to a
  // provider without staff auth in front of it — see the admin PRD.
  admin: "frontend",
  design: "frontend",
  studio: "frontend",
  "sailor-docs": "frontend",
  router: "frontend",
  forge: "frontend",
  kcq: "frontend",
  "kcq-docs": "frontend",
  gateway: "edgeGateway",
  "python-ai": "originBackend",
} as const satisfies Record<DeployableService, DeploySurface>;

// This repository's production default: Fly Machines for every frontend and
// the origin backend, Cloudflare Workers for the edge gateway. Vercel remains
// an allowed target for scaffolds that select it (`--deploy=vercel`), but it
// is no longer the default — the Vercel deploy surface was retired on
// 2026-09-22.
const DEFAULT_TARGET_BY_SURFACE = {
  frontend: "fly",
  edgeGateway: "cloudflare-workers",
  originBackend: "fly",
} as const satisfies {
  [Surface in DeploySurface]: (typeof TARGETS_BY_SURFACE)[Surface][number];
};

export type DeployTargetMap = Record<DeployableService, DeployTarget>;
export type DeployTargetOverrides = Partial<Record<DeployableService, DeployTarget>>;
export type DeployTargetEnv = Record<string, string | undefined>;

export function isDeployableService(service: string): service is DeployableService {
  return DEPLOYABLE_SERVICES.includes(service as DeployableService);
}

function assertDeployableService(service: string): asserts service is DeployableService {
  if (!isDeployableService(service)) {
    throw new Error(
      `Unknown deploy service '${service}'. Deploy targets apply only to apps/backends, not packages.`,
    );
  }
}

export function deployTargetEnvKey(service: string): string {
  assertDeployableService(service);
  return `DEPLOY_TARGET_${service.toUpperCase().replace(/-/g, "_")}`;
}

export function getDeploySurface(service: string): DeploySurface {
  assertDeployableService(service);
  return SERVICE_SURFACES[service];
}

export function getDefaultDeployTarget(service: string): DeployTarget {
  const surface = getDeploySurface(service);
  return DEFAULT_TARGET_BY_SURFACE[surface];
}

export function getDefaultDeployTargets(): DeployTargetMap {
  return Object.fromEntries(
    DEPLOYABLE_SERVICES.map((service) => [service, getDefaultDeployTarget(service)]),
  ) as DeployTargetMap;
}

export function resolveDeployTarget(service: string, env: DeployTargetEnv): DeployTarget {
  const surface = getDeploySurface(service);
  const value = env[deployTargetEnvKey(service)] ?? getDefaultDeployTarget(service);
  const allowed = TARGETS_BY_SURFACE[surface] as readonly string[];

  if (!allowed.includes(value)) {
    throw new Error(
      `Deploy target '${value}' is not allowed for service '${service}' (${surface}). Allowed targets: ${allowed.join(
        ", ",
      )}.`,
    );
  }

  return value as DeployTarget;
}

export function resolveDeployTargets(env: DeployTargetEnv): DeployTargetMap {
  return Object.fromEntries(
    DEPLOYABLE_SERVICES.map((service) => [service, resolveDeployTarget(service, env)]),
  ) as DeployTargetMap;
}

export function resolveDeployTargetConfig(
  overrides: Record<string, string | undefined>,
): DeployTargetMap {
  const env: DeployTargetEnv = {};

  for (const [service, target] of Object.entries(overrides)) {
    env[deployTargetEnvKey(service)] = target;
  }

  return resolveDeployTargets(env);
}
