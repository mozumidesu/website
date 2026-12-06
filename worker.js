// translate.zolatau.com is served from public/translate/, everything else from public/.
// zolatau.com/discord and zolatau.com/telegram are public/discord/ and public/telegram/.
// translate.zolatau.com/privacy is public/translate/privacy/.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname;

    if (host === "www.zolatau.com") {
      url.hostname = "zolatau.com";
      return Response.redirect(url.toString(), 301);
    }

    // The ready-made builds of the plugin are handed out by a Worker of their
    // own, so a download never depends on anything here.
    if (url.pathname === "/builds" || url.pathname.startsWith("/builds/")) {
      const rest = url.pathname.slice("/builds".length);
      return Response.redirect("https://builds.zolatau.com" + rest + url.search, 301);
    }

    const onTranslate = host.startsWith("translate.");
    const ours = host === "zolatau.com" || host.endsWith(".zolatau.com");
    const inTranslateDir = url.pathname === "/translate" || url.pathname.startsWith("/translate/");
    const privacy = /^\/privacy(\/|\/index\.html)?$/.test(url.pathname);

    // The install pages of the two platforms live on zolatau.com.
    const platform = url.pathname.match(/^\/(discord|telegram)(\/.*)?$/);
    if (platform && host !== "zolatau.com" && !host.endsWith(".workers.dev")) {
      return Response.redirect("https://zolatau.com/" + platform[1] + "/" + url.search, 301);
    }

    if (onTranslate) {
      if (inTranslateDir) {
        url.pathname = url.pathname.replace(/^\/translate/, "") || "/";
        return Response.redirect(url.toString(), 301);
      }
      if (url.pathname === "/" || url.pathname === "/index.html") {
        return env.ASSETS.fetch(new Request(new URL("/translate/", url), request));
      }
      // The plugin's privacy page, at the address its links use.
      if (privacy) {
        return env.ASSETS.fetch(new Request(new URL("/translate/privacy/", url), request));
      }
    } else if (ours && privacy) {
      return Response.redirect("https://translate.zolatau.com/privacy" + url.search, 301);
    } else if (ours && inTranslateDir) {
      url.hostname = "translate.zolatau.com";
      url.pathname = url.pathname.replace(/^\/translate/, "") || "/";
      return Response.redirect(url.toString(), 301);
    }

    return env.ASSETS.fetch(request);
  }
};
