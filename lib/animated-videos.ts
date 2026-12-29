/**
 * Animated pictures served as a small video instead (TTR-5612). The firewall diagram on /firewall-security/ was a 2.8 MB GIF
 * (1.9 MB as animated WebP); the same animation as an H.264 MP4 at the content column's width is about 100 KB. It shows the
 * same: a still first frame until it is near the screen, then the loop (the site runtime starts it; reduced motion keeps
 * the still frame). Width and height are set, so nothing on the page moves while it loads.
 */
export const ANIMATED_VIDEOS: Record<string, { video: string; poster: string }> = {
  "/images/2024/08/Firewall-managementProtected-by-TTR-Technology-247-1.gif": {
    video: "/video/firewall-management-247.mp4",
    poster: "/video/firewall-management-247-poster.webp",
  },
};
