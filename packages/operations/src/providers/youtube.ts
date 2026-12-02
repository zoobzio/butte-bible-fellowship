import type { FeedVideo } from "../types/feed";
import type { YoutubeProvider } from "../types/sermons";

import { BadGatewayException, Provider } from "open-apiary";

import { CHANNEL, FEED, FEED_TIMEOUT } from "../constants/youtube";
import { YoutubeContract } from "../contracts/admin";
import { parseFeed } from "../utils/feed";

/**
 * The church's YouTube channel, as its public feed lists it, read with no
 * key. A feed that cannot be reached, or answers with anything but itself,
 * is YouTube's fault and not the asker's: a 502.
 */
export default class ChannelFeed extends Provider implements YoutubeProvider {
  static readonly contract = YoutubeContract;

  /** The channel read, by its id. A subclass names another. */
  protected readonly channel: string = CHANNEL;

  async videos(): Promise<FeedVideo[]> {
    const url = `${FEED}?channel_id=${encodeURIComponent(this.channel)}`;
    let response: Response;
    try {
      response = await fetch(url, {
        signal: AbortSignal.timeout(FEED_TIMEOUT),
      });
    } catch (cause) {
      this.log.warn("youtube.unreachable", {
        error: cause instanceof Error ? cause.message : String(cause),
      });
      throw new BadGatewayException("YouTube could not be reached");
    }
    if (!response.ok) {
      throw new BadGatewayException(`YouTube answered ${response.status}`);
    }
    return parseFeed(await response.text());
  }
}
