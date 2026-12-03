const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;

export const starterShorts = ['AaWdVp_py4Y', '0HAETg7L15o', 'Eqsi1R_yWr4'];

export async function fetchShortsPage(key: string, pageToken?: string): Promise<{
    ids: string[];
    nextPageToken?: string;
}> {
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.search = new URLSearchParams({
        part: 'id',
        type: 'video',
        q: '#shorts',
        videoDuration: 'short',
        videoEmbeddable: 'true',
        videoSyndicated: 'true',
        safeSearch: 'moderate',
        maxResults: '25',
        fields: 'nextPageToken,items(id(videoId))',
    }).toString();
    if (pageToken) {
        url.searchParams.set('pageToken', pageToken);
    }
    const response = await fetch(url, {
        headers: { 'X-Goog-Api-Key': key },
        signal: AbortSignal.timeout(10000),
        redirect: 'error',
    });
    if (!response.ok) {
        throw new Error('YouTube search failed');
    }
    const page = await response.json() as {
        nextPageToken?: string;
        items?: Array<{ id?: { videoId?: string } }>;
    };
    return {
        ids: (page.items ?? []).map(item => item.id?.videoId)
            .filter((id): id is string => typeof id === 'string' && videoIdPattern.test(id)),
        nextPageToken: typeof page.nextPageToken === 'string' ? page.nextPageToken : undefined,
    };
}
