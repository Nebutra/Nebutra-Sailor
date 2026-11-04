/**
 * The slice of `figma.variables` the importer uses, as plain interfaces.
 *
 * The core never touches the `figma` global: code.ts passes `figma.variables`
 * in (and type-checks that it fits), the tests pass a fake. Types are kept
 * loose where Figma's are unions the core only copies through (scopes, values).
 */

export interface PluginDataHost {
  getSharedPluginData(namespace: string, key: string): string;
  setSharedPluginData(namespace: string, key: string, value: string): void;
}

export interface CollectionHandle extends PluginDataHost {
  readonly id: string;
  name: string;
  readonly remote: boolean;
  /** An extended collection inherits its variables from a library; the importer leaves it alone. */
  readonly isExtension: boolean;
  readonly modes: ReadonlyArray<{ modeId: string; name: string }>;
  readonly defaultModeId: string;
  addMode(name: string): string;
  renameMode(modeId: string, newName: string): void;
  removeMode(modeId: string): void;
  remove(): void;
}

export interface AliasValue {
  type: "VARIABLE_ALIAS";
  id: string;
}

export interface VariableHandle extends PluginDataHost {
  readonly id: string;
  name: string;
  description: string;
  readonly remote: boolean;
  readonly variableCollectionId: string;
  readonly resolvedType: string;
  scopes: string[];
  readonly codeSyntax: { readonly WEB?: string };
  readonly valuesByMode: { readonly [modeId: string]: unknown };
  setValueForMode(modeId: string, value: unknown): void;
  setVariableCodeSyntax(platform: "WEB", value: string): void;
}

export interface VariablesApi {
  getLocalVariableCollectionsAsync(): Promise<CollectionHandle[]>;
  getLocalVariablesAsync(): Promise<VariableHandle[]>;
  createVariableCollection(name: string): CollectionHandle;
  createVariable(
    name: string,
    collection: CollectionHandle,
    type: "COLOR" | "FLOAT" | "STRING",
  ): VariableHandle;
  createVariableAlias(variable: VariableHandle): AliasValue;
}
