import type { ParsedBlock } from '../../lib/parser';
import { Youtube, MonitorPlay, Link as LinkIcon } from 'lucide-react';

interface EmbedBlockProps {
  block: ParsedBlock;
}

// Match a hostname exactly or as a subdomain of an allowed domain, so that
// look-alike hosts (e.g. "vimeo.com.evil.com") cannot slip through.
function hostMatches(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

export default function EmbedBlock({ block }: EmbedBlockProps) {
  const url = block.content.trim();

  if (!url) return null;

  // Parse against the real host instead of naive substring checks. Only
  // http(s) URLs from trusted providers are ever placed into an <iframe> src;
  // anything else falls back to a plain link, preventing iframe injection
  // (e.g. javascript: URLs or attacker-controlled hosts).
  let parsed: URL | null = null;
  try {
    parsed = new URL(url);
  } catch {
    parsed = null;
  }

  const isHttp = parsed?.protocol === 'https:' || parsed?.protocol === 'http:';
  const host = parsed && isHttp ? parsed.hostname.toLowerCase() : '';

  const isYoutube = host !== '' && (hostMatches(host, 'youtube.com') || hostMatches(host, 'youtu.be'));
  const isVimeo = host !== '' && hostMatches(host, 'vimeo.com');
  const isTwitter = host !== '' && (hostMatches(host, 'twitter.com') || hostMatches(host, 'x.com'));

  // Only expose http(s) links in the fallback anchor; block javascript:/data:
  // and other dangerous schemes.
  const safeLinkUrl = isHttp ? url : null;

  let embedUrl: string | null = null;

  if (isYoutube) {
    const match = url.match(/(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i);
    if (match && match[1]) {
      embedUrl = `https://www.youtube.com/embed/${match[1]}`;
    }
  } else if (isVimeo) {
    const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
    if (match && match[1]) {
      embedUrl = `https://player.vimeo.com/video/${match[1]}`;
    }
  }

  return (
    <div className="embed-block">
      <div className="embed-header">
        {isYoutube ? <Youtube size={16} className="text-red" /> :
          isVimeo ? <MonitorPlay size={16} className="text-blue" /> :
            <LinkIcon size={16} className="text-secondary" />}
        <span className="font-semibold text-secondary text-sm tracking-wide uppercase">
          {isYoutube ? 'YouTube Embed' : isVimeo ? 'Vimeo Embed' : isTwitter ? 'Tweet Embed' : 'External Embed'}
        </span>
      </div>

      <div className="embed-container">
        {embedUrl ? (
          <iframe
            src={embedUrl}
            title="Embedded content"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : safeLinkUrl ? (
          <a href={safeLinkUrl} target="_blank" rel="noopener noreferrer" className="embed-fallback-link">
            <LinkIcon size={24} className="text-accent mb-2" />
            <span>Open Embedded Link</span>
            <span className="embed-url-text">{url}</span>
          </a>
        ) : (
          <div className="embed-fallback-link">
            <LinkIcon size={24} className="text-accent mb-2" />
            <span>Unsupported or unsafe link</span>
            <span className="embed-url-text">{url}</span>
          </div>
        )}
      </div>

      <style>{`
        .embed-block {
          background: var(--color-surface);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-lg);
          padding: 16px;
          margin: 16px 0;
          font-family: var(--font-ui);
          box-shadow: var(--shadow-sm);
        }

        .embed-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 16px;
        }

        .embed-container {
          position: relative;
          width: 100%;
          padding-top: 56.25%; /* 16:9 Aspect Ratio */
          border-radius: var(--radius-md);
          overflow: hidden;
          background: var(--color-surface-2);
          border: 1px solid var(--color-border);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .embed-container iframe {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
        }

        .embed-fallback-link {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-decoration: none;
          color: var(--color-text-1);
          font-weight: 500;
          transition: background 0.2s;
        }

        .embed-fallback-link:hover {
          background: var(--color-surface-2);
        }

        .embed-url-text {
          font-size: 12px;
          color: var(--color-text-3);
          margin-top: 8px;
          font-weight: 400;
          max-width: 80%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
      `}</style>
    </div>
  );
}
