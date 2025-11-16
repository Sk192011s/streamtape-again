import { LINK_LIST } from "./links.ts";

/**
 * Sends a browser-simulated request to a single link to activate it.
 * @param link Streamtape video URL.
 */
async function activateStreamtapeLink(link: string): Promise<string> {
    const startTime = Date.now();
    try {
        const response = await fetch(link, {
            method: "GET",
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
                "Accept-Language": "en-US,en;q=0.5"
            }
        });

        if (response.status === 200) {
            return `SUCCESS: ${link} activated. Status: ${response.status}. (${Date.now() - startTime}ms)`;
        } else {
            return `ERROR: ${link} failed. Status: ${response.status}.`;
        }
    } catch (error) {
        return `FATAL ERROR: ${link} network issue: ${(error as Error).message}`;
    }
}

/**
 * Main handler function executed when the Deno Deploy endpoint is hit.
 */
async function handler(req: Request): Promise<Response> {
    const startTime = Date.now();
    const url = new URL(req.url);

    // Only run activation if the correct path is hit by the scheduler.
    if (url.pathname !== "/activate") {
        return new Response("OK. Hit /activate on this domain to run the job.", { status: 200 });
    }

    if (LINK_LIST.length === 0) {
        return new Response("ERROR: LINK_LIST is empty in links.ts. Cannot run activation job.", { status: 500 });
    }

    // Process all links concurrently.
    const activationPromises = LINK_LIST.map(link => activateStreamtapeLink(link));
    const results = await Promise.all(activationPromises);
    
    const logOutput = results.join("\n");
    
    // Log results to Deno Deploy console.
    console.log(`Job finished in ${Date.now() - startTime}ms. Results:\n${logOutput}`);
    
    // Return the log output as the response.
    return new Response(logOutput, {
        status: 200,
        headers: { "Content-Type": "text/plain" }
    });
}

// Start the Deno Deploy server
Deno.serve(handler);
