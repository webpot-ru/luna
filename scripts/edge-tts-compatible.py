"""Run the existing Edge TTS CLI with the October 2026 synthesis endpoint.

Same package, voices and MP3 format; no installed-package files are modified.
Based on upstream rany2/edge-tts PR491. No alternate hosts or proxy retries.
"""
import argparse
import asyncio
import importlib.metadata
import sys
from datetime import timezone
from email.utils import parsedate_to_datetime


def parse_http_date(value):
    try:
        parsed = parsedate_to_datetime(value)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed.timestamp()
    except (TypeError, ValueError, IndexError):
        return None


def configure_endpoint(constants, communicate, drm):
    token = getattr(constants, "TRUSTED_CLIENT_TOKEN", None)
    if token:
        url = (
            "wss://api.msedgeservices.com/tts/cognitiveservices/websocket/v1"
            f"?Ocp-Apim-Subscription-Key={token}"
        )
        constants.WSS_URL = url
        if hasattr(communicate, "WSS_URL"):
            communicate.WSS_URL = url
    if hasattr(drm, "DRM"):
        drm.DRM.parse_rfc2616_date = staticmethod(parse_http_date)


def fallback_cli_main(argv=None):
    import edge_tts

    parser = argparse.ArgumentParser()
    parser.add_argument("--voice", "-v", required=True)
    parser.add_argument("--text", "-t", required=True)
    parser.add_argument("--write-media", required=True)
    parser.add_argument("--rate", default="+0%")
    parser.add_argument("--volume", default="+0%")
    parser.add_argument("--pitch", default="+0Hz")
    args, _ = parser.parse_known_args(argv)
    communicate = edge_tts.Communicate(
        args.text,
        args.voice,
        rate=args.rate,
        volume=args.volume,
        pitch=args.pitch,
    )
    asyncio.run(communicate.save(args.write_media))


def resolve_cli_main():
    try:
        from edge_tts.util import main as cli_main
        return cli_main
    except ImportError:
        pass
    try:
        eps = importlib.metadata.entry_points(group="console_scripts")
        for ep in eps:
            if ep.name == "edge-tts":
                return ep.load()
    except Exception:
        pass
    try:
        from edge_tts.cli import main as cli_main
        return cli_main
    except ImportError:
        pass
    return fallback_cli_main


def main():
    from edge_tts import communicate, constants, drm
    configure_endpoint(constants, communicate, drm)
    cli_main = resolve_cli_main()
    try:
        cli_main()
    except Exception as error:
        # Do not expose websocket URLs, query authentication or response headers.
        status = getattr(error, "status", None)
        print(f"Edge TTS failed: {type(error).__name__}; HTTP status={status or 'unavailable'}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
