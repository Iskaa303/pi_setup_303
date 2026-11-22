/**
 * Build an OpenAI SDK credential callback backed by Microsoft Entra ID.
 *
 * Azure Identity caches tokens and refreshes them before expiry. The OpenAI
 * SDK calls the returned function for each request, allowing a long-running
 * OpenWiki model to use refreshed credentials without reconstruction.
 * Identity is loaded only when the callback is first invoked. A configured
 * federated token file selects workload identity explicitly; otherwise the
 * default Azure credential chain is used.
 *
 * @param baseURL - OpenAI-compatible endpoint that will receive the token.
 * @param scope - Entra OAuth scope accepted by the target gateway.
 * @returns An asynchronous API-key callback for the OpenAI SDK.
 * @throws When the endpoint is unsafe or token acquisition fails.
 */
export declare function createEntraTokenProvider(baseURL: string | undefined, scope: string): () => Promise<string>;
