/**
 * Campus Connect Client-Side Analytics & Telemetry
 * Provides privacy-respecting event tracking with hooks for GA4, Plausible, or local telemetry.
 */

class Analytics {
  constructor() {
    this.enabled = true;
    this.debug = import.meta.env?.DEV ?? false;
  }

  /** Log or dispatch an event */
  track(eventName, params = {}) {
    if (!this.enabled) return;

    const payload = {
      event: eventName,
      timestamp: new Date().toISOString(),
      url: window.location.pathname + window.location.search,
      ...params,
    };

    if (this.debug) {
      console.debug(`[Analytics] ${eventName}`, payload);
    }

    // Google Analytics 4 integration if gtag is mounted on window
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    }

    // Plausible integration if available
    if (typeof window.plausible === 'function') {
      window.plausible(eventName, { props: params });
    }
  }

  /** Track page navigation */
  pageView(path = window.location.pathname) {
    this.track('page_view', { page_path: path });
  }

  /** Track a search action */
  search(query, moduleType = 'all', resultsCount = null) {
    this.track('search', {
      search_term: query,
      module_type: moduleType,
      results_count: resultsCount,
    });
  }

  /** Track viewing a listing */
  listingView(listingId, listingType, title) {
    this.track('view_item', {
      item_id: listingId,
      item_category: listingType,
      item_name: title,
    });
  }

  /** Track an application submitted */
  jobApply(listingId, jobTitle) {
    this.track('apply_job', {
      listing_id: listingId,
      job_title: jobTitle,
    });
  }

  /** Track a new listing published */
  createListing(listingType, title) {
    this.track('create_listing', {
      item_category: listingType,
      item_name: title,
    });
  }
}

export const analytics = new Analytics();
