import { z } from "zod";
import type { DesignTool } from "./tools";

/**
 * A tool's parameters as rows for the docs page, read from the zod schema the
 * server validates calls with. Input-side JSON Schema, so a parameter with a
 * default reads as optional, which is what a caller sees.
 */

export interface ToolParameter {
  name: string;
  /** The JSON Schema type, or "enum" when the value is one of a fixed list. */
  type: string;
  required: boolean;
  /** The default as JSON (`"documented"`, `10`), or null. */
  default: string | null;
  values: string[] | null;
  /** The bounds in words ("1 to 25", "up to 80 characters"), or null. */
  range: string | null;
  description: string | null;
}

interface JsonProperty {
  type?: string;
  enum?: unknown[];
  default?: unknown;
  description?: string;
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
}

function rangeOf(property: JsonProperty): string | null {
  const { minLength, maxLength, minimum, maximum } = property;
  if (maxLength !== undefined) {
    return minLength ? `${minLength} to ${maxLength} characters` : `up to ${maxLength} characters`;
  }
  if (minimum !== undefined && maximum !== undefined) return `${minimum} to ${maximum}`;
  if (maximum !== undefined) return `at most ${maximum}`;
  if (minimum !== undefined) return `at least ${minimum}`;
  return null;
}

export function toolParameters(tool: Pick<DesignTool, "input">): ToolParameter[] {
  const schema = z.toJSONSchema(tool.input, { io: "input" }) as {
    properties?: Record<string, JsonProperty>;
    required?: string[];
  };
  const required = new Set(schema.required ?? []);
  return Object.entries(schema.properties ?? {}).map(([name, property]) => ({
    name,
    type: property.enum ? "enum" : (property.type ?? "unknown"),
    required: required.has(name),
    default: property.default === undefined ? null : JSON.stringify(property.default),
    values: property.enum ? property.enum.map(String) : null,
    range: rangeOf(property),
    description: property.description ?? null,
  }));
}
