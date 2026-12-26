/* eslint-disable react-hooks/purity */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CloseOutlined,
  EyeOutlined,
  HeartFilled,
  HeartOutlined,
  EnvironmentOutlined,
  GlobalOutlined,
  PhoneOutlined,
  StarFilled,
  StarOutlined,
  UserOutlined,
  CalendarOutlined,
  InfoCircleOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  PictureOutlined,
  ShareAltOutlined,
  WhatsAppOutlined,
  FacebookFilled,
  TwitterOutlined,
  SendOutlined,
  MailOutlined,
  XOutlined,
  LinkedinFilled,
  LinkOutlined,
} from "@ant-design/icons";
import { Image, Skeleton, Modal, message, Input, Button, Rate } from "antd";
import "@/styles/map/detailscard.css";

import { loadEventFullData } from "@/services/gateway/eventService";
import { PlaceImageGallery } from "./PlaceImageGallery";
import { useAuthStore } from "@/stores/authStore";
import {
  postBookmark,
  postLike,
  postReview,
} from "@/services/engagement/engagementService";
import recentEventStore from "@/stores/recentEventStore";

const EMPTY_ARRAY = [];

function getRelativeDate(date) {
  if (!date) return "";

  const reviewDate = new Date(date);
  const now = new Date();

  if (Number.isNaN(reviewDate.getTime())) return "";

  const diffMs = now - reviewDate;

  if (diffMs < 0) return "Just now";

  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (days < 1) return "Today";

  if (days === 1) return "1 day ago";

  if (days < 30) return `${days} days ago`;

  const months = Math.floor(days / 30);

  if (months === 1) return "1 month ago";

  if (months < 12) return `${months} months ago`;

  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  if (years === 1 && remainingMonths === 0) {
    return "1 year ago";
  }

  if (remainingMonths === 0) {
    return `${years} years ago`;
  }

  return `${years} years ${remainingMonths} month${
    remainingMonths > 1 ? "s" : ""
  } ago`;
}

function formatNumber(value) {
  if (value == null || value === "") return "0";

  const number = Number(value);

  if (Number.isNaN(number)) return "0";

  return number.toLocaleString();
}

function formatDate(date) {
  if (!date) return null;

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return null;

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTime(date) {
  if (!date) return null;

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return null;

  return parsed.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatSlug(slug) {
  if (!slug) return "";

  return slug.replace(/-/g, " ").replace(/\s+/g, " ").trim();
}

function getAmenityIcon(iconSlug) {
  if (!iconSlug) {
    return <CheckCircleFilled />;
  }

  return <i className={`bi ${iconSlug}`} />;
}

function getInitials(name) {
  if (!name) return "?";

  const parts = name.trim().split(/\s+/);

  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }

  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(
    0,
  )}`.toUpperCase();
}

function RatingStars({ rating = 0, size = "normal" }) {
  const value = Number(rating) || 0;

  return (
    <div className={`sw-place-rating-stars ${size === "small" ? "small" : ""}`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span className="sw-place-rating-star" key={star}>
          <StarOutlined />

          <span
            className="sw-place-rating-star-fill"
            style={{
              width: `${Math.min(
                Math.max((value - (star - 1)) * 100, 0),
                100,
              )}%`,
            }}
          >
            <StarFilled />
          </span>
        </span>
      ))}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="sw-place-details-skeleton">
      <Skeleton
        active
        paragraph={{
          rows: 2,
        }}
      />

      <div className="sw-place-skeleton-grid">
        <Skeleton active paragraph={{ rows: 1 }} />
        <Skeleton active paragraph={{ rows: 1 }} />
      </div>
    </div>
  );
}

export default function PlaceDetailsCard({
  place,
  open = false,
  categoryDrawerOpen = false,
  navigationDrawerOpen = false,
  onClose,
  setLoadingDetails,
  loadingDetails,
  setAuthModalOpen,
  onRequestDirections,
  currentLocation,
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const openGallery = (index = 0) => {
    setGalleryIndex(index);
    setGalleryOpen(true);
  };
  const [isLiked, setIsLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareOptions, setShareOptions] = useState([]);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [index, setIndex] = useState(0);
  const addRecentEvent = recentEventStore((state) => state.addRecentEvent);

  useEffect(() => {
    if (!open || !place?.entity_id) {
      setTimeout(() => setData(null), 0);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    const fetchDetails = async () => {
      setLoadingDetails(true);
      setError(false);
      setData(null);
      setActiveTab("overview");
      addRecentEvent(place?.entity_id);

      try {
        const response = await loadEventFullData({
          dataId: place.entity_id,
          userId: user ? user.id : null,
          signal: controller.signal,
        });

        if (!cancelled) {
          setData(response?.data || response || null);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load place details:", err);
          setError(true);
        }
      } finally {
        if (!cancelled) {
          setLoadingDetails(false);
        }
      }
    };

    fetchDetails();

    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, place?.entity_id, index, user?.id]);

  useEffect(() => {
    setTimeout(() => {
      if (data) {
        setIsLiked(Boolean(data.is_liked));
        setIsBookmarked(Boolean(data.is_bookmarked));
      }
    }, 0);
  }, [data]);

  if (!open || !place) {
    return null;
  }

  const handleLike = async () => {
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }

    const previousValue = isLiked;
    setIsLiked(!previousValue);
    try {
      await postLike({
        user_id: user.id,
        user_name: user.first_name,
        entity: place.entity_id,
      });
    } catch (error) {
      setIsLiked(previousValue);
    }
  };

  const handleBookmark = async () => {
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }

    const previousValue = isBookmarked;
    setIsBookmarked(!previousValue);
    try {
      await postBookmark({
        user_id: user.id,
        user_name: user.first_name,
        entity: place.entity_id,
      });
    } catch (error) {
      setIsBookmarked(previousValue);
    }
  };

  const handleReview = () => {
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }

    setReviewRating(0);
    setReviewComment("");
    setReviewModalOpen(true);
  };

  const handleShare = () => {
    const url = `${window.location.origin}/events/${data.slug}`;
    const title = data?.title || "SwahiliExpi";

    const shareOptions = [
      {
        name: "WhatsApp",
        type: "whatsapp",
        icon: <WhatsAppOutlined />,
        url: `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`,
      },
      {
        name: "Facebook",
        type: "facebook",
        icon: <FacebookFilled />,
        url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      },
      {
        name: "Telegram",
        type: "telegram",
        icon: <SendOutlined />,
        url: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
      },
      {
        name: "X",
        type: "x",
        icon: <XOutlined />,
        url: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
      },
      {
        name: "LinkedIn",
        type: "linkedin",
        icon: <LinkedinFilled />,
        url: `https://www.linkedin.com/shareArticle?mini=true&url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`,
      },
      {
        name: "Email",
        type: "email",
        icon: <MailOutlined />,
        url: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`,
      },
      {
        name: "Copy Link",
        type: "copy",
        icon: <LinkOutlined />,
      },
    ];

    setShareOptions(shareOptions);
    setShareModalOpen(true);
  };

  const handleSubmitReview = async () => {
    const comment = reviewComment.trim();

    if (!reviewRating) {
      message.warning("Please select a rating");
      return;
    }

    if (!comment) {
      message.warning("Please write a review");
      return;
    }

    if (!place?.entity_id) {
      return;
    }

    setReviewSubmitting(true);

    const payload = {
      user_id: user.id,
      user_name: user.first_name,
      entity: place.entity_id,
      rating: reviewRating,
      comment,
    };

    try {
      await postReview(payload);

      message.success("Review submitted successfully");

      setReviewModalOpen(false);
      setReviewRating(0);
      setReviewComment("");

      setIndex((prev) => prev + 1);
    } catch (error) {
      console.error("Failed to submit review:", error);

      message.error(
        error?.response?.data?.detail ||
          error?.response?.data?.message ||
          "Failed to submit review. Please try again.",
      );
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <>
      <aside
        className={`sw-place-details-card ${
          categoryDrawerOpen || navigationDrawerOpen
            ? "sw-place-details-card--drawer-open"
            : "sw-place-details-card--drawer-closed"
        }`}
      >
        {loadingDetails ? (
          <LoadingDetails onClose={onClose} />
        ) : error ? (
          <ErrorDetails onClose={onClose} />
        ) : (
          <LoadedDetails
            onRequestDirections={onRequestDirections}
            currentLocation={currentLocation}
            data={data}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onClose={onClose}
            setGalleryOpen={setGalleryOpen}
            onLike={handleLike}
            onBookmark={handleBookmark}
            onShare={handleShare}
            onComment={handleReview}
            isLiked={isLiked}
            isBookmarked={isBookmarked}
          />
        )}
      </aside>
      <PlaceImageGallery
        open={galleryOpen}
        medias={data?.medias || []}
        currentIndex={galleryIndex}
        title={data?.title || "Place"}
        onClose={() => setGalleryOpen(false)}
        onChange={setGalleryIndex}
      />
      <SharedSection
        shareModalOpen={shareModalOpen}
        setShareModalOpen={setShareModalOpen}
        shareOptions={shareOptions}
        data={data}
      />
      <ReviewSection
        reviewModalOpen={reviewModalOpen}
        setReviewModalOpen={setReviewModalOpen}
        reviewRating={reviewRating}
        setReviewRating={setReviewRating}
        reviewComment={reviewComment}
        setReviewComment={setReviewComment}
        reviewSubmitting={reviewSubmitting}
        handleSubmitReview={handleSubmitReview}
      />
    </>
  );
}

/* =========================================================
   LOADING
========================================================= */

function LoadingDetails({ onClose }) {
  return (
    <>
      <div className="sw-place-details-hero sw-place-details-hero-loading">
        <Skeleton.Image active className="sw-place-details-image-skeleton" />

        <button
          type="button"
          className="sw-place-details-close"
          onClick={onClose}
          aria-label="Close place details"
        >
          <CloseOutlined />
        </button>
      </div>

      <div className="sw-place-details-loading-content">
        <Skeleton
          active
          title={{
            width: "72%",
          }}
          paragraph={{
            rows: 2,
            width: ["55%", "40%"],
          }}
        />

        <div className="sw-place-details-loading-stats">
          <Skeleton.Input active size="small" />
          <Skeleton.Input active size="small" />
          <Skeleton.Input active size="small" />
          <Skeleton.Input active size="small" />
        </div>

        <Skeleton active paragraph={{ rows: 1 }} />

        <div className="sw-place-details-loading-amenities">
          {[1, 2, 3, 4, 5].map((item) => (
            <Skeleton.Avatar key={item} active size="small" shape="circle" />
          ))}
        </div>

        <div className="sw-place-details-loading-tabs">
          {[1, 2, 3, 4, 5].map((item) => (
            <Skeleton.Input key={item} active size="small" />
          ))}
        </div>

        <DetailSkeleton />
      </div>
    </>
  );
}

/* =========================================================
   ERROR
========================================================= */

function ErrorDetails({ onClose }) {
  return (
    <div className="sw-place-details-error">
      <button
        type="button"
        className="sw-place-details-close"
        onClick={onClose}
        aria-label="Close place details"
      >
        <CloseOutlined />
      </button>

      <div className="sw-place-error-icon">
        <InfoCircleOutlined />
      </div>

      <h3>Unable to load details</h3>

      <p>{`We couldn't load information about this place. Please try again.`}</p>
    </div>
  );
}

/* =========================================================
   LOADED DETAILS
========================================================= */

function LoadedDetails({
  onRequestDirections,
  currentLocation,
  data,
  activeTab,
  setActiveTab,
  onClose,
  setGalleryOpen,
  onLike,
  onBookmark,
  onShare,
  onComment,
  isLiked,
  isBookmarked,
}) {
  if (!data) {
    return (
      <div className="sw-place-details-empty">
        <InfoCircleOutlined />
        <span>No place information available.</span>
      </div>
    );
  }

  const medias = Array.isArray(data.medias) ? data.medias : EMPTY_ARRAY;
  const amenities = Array.isArray(data.amenities)
    ? data.amenities
    : EMPTY_ARRAY;

  const statistics = data.statistics || {};

  const rating = Number(statistics.average_rating) || 0;
  const reviewCount = Number(statistics.review_count) || 0;

  return (
    <>
      {/* =====================================================
          HERO
      ===================================================== */}

      <div className="sw-place-details-hero">
        {medias.length > 0 ? (
          <>
            <div
              className="sw-place-details-image-wrapper"
              onClick={() => setGalleryOpen(true)}
            >
              <Image
                src={medias[0]?.url}
                alt={data.title || "Place"}
                className="sw-place-details-image"
                preview={false}
              />

              <div className="sw-place-image-preview-mask">
                <span>Click to preview</span>
              </div>

              {medias.length > 1 && (
                <div className="sw-place-image-count">
                  <PictureOutlined />
                  <span>{medias.length}</span>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="sw-place-details-image-empty">
            <EnvironmentOutlined />
            <span>No photos available</span>
          </div>
        )}

        <div className="sw-place-details-hero-gradient" />

        <button
          type="button"
          className="sw-place-details-close"
          onClick={onClose}
        >
          <CloseOutlined />
        </button>
      </div>

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="sw-place-details-header">
        <div className="sw-place-details-title-row">
          <div className="sw-place-details-title">
            <h1>{data.title || "Untitled"}</h1>

            {data.slug && (
              <span className="sw-place-details-slug">
                {formatSlug(data.slug)}
              </span>
            )}
          </div>

          {data.is_featured && (
            <span className="sw-place-featured">
              <StarFilled />
              Featured
            </span>
          )}
        </div>

        <div className="sw-place-details-category-actions">
          <div className="sw-place-details-category-row">
            {data.category_name && (
              <span className="sw-place-category">{data.category_name}</span>
            )}

            {data.sub_category_name && (
              <>
                <span className="sw-place-category-separator">•</span>

                <span className="sw-place-subcategory">
                  {data.sub_category_name}
                </span>
              </>
            )}
          </div>

          <div className="sw-place-details-actions">
            <button
              type="button"
              className={`sw-place-action ${isLiked ? "active-like" : ""}`}
              title={isLiked ? "Unlike" : "Like"}
              aria-label={isLiked ? "Unlike event" : "Like event"}
              onClick={onLike}
            >
              {isLiked ? <HeartFilled /> : <HeartOutlined />}
            </button>

            <button
              type="button"
              className="sw-place-action"
              title="Share"
              aria-label="Share event"
              onClick={onShare}
            >
              <ShareAltOutlined />
            </button>

            <button
              type="button"
              className={`sw-place-action ${
                isBookmarked ? "active-bookmark" : ""
              }`}
              title={isBookmarked ? "Remove bookmark" : "Bookmark"}
              aria-label={isBookmarked ? "Remove bookmark" : "Bookmark event"}
              onClick={onBookmark}
            >
              {isBookmarked ? (
                <i className="bi bi-bookmark-fill" />
              ) : (
                <i className="bi bi-bookmark" />
              )}
            </button>

            <button
              type="button"
              className="sw-place-action"
              title="Write a review"
              aria-label="Write a review"
              onClick={onComment}
            >
              <i className="bi bi-chat" />
            </button>
          </div>
        </div>

        {/* =====================================================
            STATS
        ===================================================== */}

        <div className="sw-place-stats-directions-row">
          <div className="sw-place-details-stats">
            <div className="sw-place-stat rating">
              <StarFilled />

              <strong>{rating.toFixed(1)}</strong>

              <span>{formatNumber(reviewCount)}</span>
            </div>

            <div className="sw-place-stat">
              <EyeOutlined />
              <span>{formatNumber(statistics.view_count)}</span>
            </div>

            <div className={`sw-place-stat ${isLiked ? "active-like" : ""}`}>
              {isLiked ? <HeartFilled /> : <HeartOutlined />}

              <span>{formatNumber(statistics.like_count)}</span>
            </div>

            <div
              className={`sw-place-stat ${isBookmarked ? "active-bookmark" : ""}`}
            >
              {isBookmarked ? (
                <i className="bi bi-bookmark-fill" />
              ) : (
                <i className="bi bi-bookmark" />
              )}

              <span>{formatNumber(statistics.bookmark_count)}</span>
            </div>
          </div>
          <EventDirections
            onRequestDirections={onRequestDirections}
            currentLocation={currentLocation}
            key={data.slug || `${data.latitude},${data.longitude}`}
            data={data}
          />
        </div>
      </div>

      {/* =====================================================
          AMENITIES
      ===================================================== */}

      <EventPublicSummary data={data} />
      <div className="sw-place-amenities-wrapper">
        {amenities.length > 0 ? (
          <div className="sw-place-amenities" aria-label="Amenities">
            {amenities.map((amenity) => (
              <div
                key={amenity.id}
                className={`sw-place-amenity ${
                  amenity.is_provided_facility ? "provided" : "not-provided"
                }`}
                title={amenity.name}
              >
                {getAmenityIcon(amenity.icon_slug)}
              </div>
            ))}
          </div>
        ) : (
          <div className="sw-place-no-amenities">
            <span>No amenities listed</span>
          </div>
        )}
      </div>

      {/* =====================================================
          TABS
      ===================================================== */}

      <div className="sw-place-details-tabs">
        <button
          type="button"
          className={activeTab === "overview" ? "active" : ""}
          onClick={() => setActiveTab("overview")}
        >
          Overview
        </button>

        <button
          type="button"
          className={activeTab === "schedule" ? "active" : ""}
          onClick={() => setActiveTab("schedule")}
        >
          Schedule
        </button>

        <button
          type="button"
          className={activeTab === "pricing" ? "active" : ""}
          onClick={() => setActiveTab("pricing")}
        >
          Pricing
        </button>

        <button
          type="button"
          className={activeTab === "reviews" ? "active" : ""}
          onClick={() => setActiveTab("reviews")}
        >
          Reviews
          {reviewCount > 0 && (
            <span className="sw-place-tab-count">
              {formatNumber(reviewCount)}
            </span>
          )}
        </button>

        <button
          type="button"
          className={activeTab === "about" ? "active" : ""}
          onClick={() => setActiveTab("about")}
        >
          About
        </button>
      </div>

      {/* =====================================================
          CONTENT
      ===================================================== */}

      <div className="sw-place-details-content">
        {activeTab === "overview" && <OverviewContent data={data} />}

        {activeTab === "schedule" && <EventScheduleInformation data={data} />}

        {activeTab === "pricing" && <EventAdmission data={data} />}

        {activeTab === "reviews" && <ReviewsContent data={data} />}

        {activeTab === "about" && <AboutContent data={data} />}
      </div>
    </>
  );
}

/* =========================================================
   OVERVIEW
========================================================= */

function OverviewContent({ data }) {
  const hasLocation =
    data.address || data.latitude != null || data.longitude != null;

  const hasOwner = data.owner_name || data.owner_id;

  const hasDescription = Boolean(data.short_description || data.description);

  return (
    <div className="sw-place-overview">
      {/* LOCATION */}

      {hasLocation && (
        <section className="sw-place-section">
          <h3>Location</h3>

          <div className="sw-place-location-card">
            <div className="sw-place-location-icon">
              <EnvironmentOutlined />
            </div>

            <div>
              {data.address && <strong>{data.address}</strong>}

              {data.latitude != null && data.longitude != null && (
                <small>
                  {Number(data.latitude).toFixed(5)},{" "}
                  {Number(data.longitude).toFixed(5)}
                </small>
              )}
            </div>
          </div>
        </section>
      )}

      {/* DESCRIPTION */}

      {hasDescription && (
        <section className="sw-place-section">
          <h3>About this place</h3>

          <p className="sw-place-description">
            {data.short_description || data.description}
          </p>
        </section>
      )}

      {/* OWNER */}

      {hasOwner && (
        <section className="sw-place-section">
          <h3>Provided by</h3>

          <div className="sw-place-owner">
            <div className="sw-place-owner-avatar">
              <UserOutlined />
            </div>

            <div>
              <span>Owner</span>

              <strong>{data.owner_name || "—"}</strong>
            </div>
          </div>
        </section>
      )}

      {/* CONTACT */}

      {(data.phone || data.phone_number || data.website || data.email) && (
        <section className="sw-place-section">
          <h3>Contact</h3>

          <div className="sw-place-contact">
            {(data.phone || data.phone_number) && (
              <a href={`tel:${data.phone || data.phone_number}`}>
                <PhoneOutlined />

                <span>{data.phone || data.phone_number}</span>
              </a>
            )}

            {data.email && (
              <a href={`mailto:${data.email}`}>
                <GlobalOutlined />
                <span>{data.email}</span>
              </a>
            )}

            {data.website && (
              <a href={data.website} target="_blank" rel="noopener noreferrer">
                <GlobalOutlined />
                <span>{data.website}</span>
              </a>
            )}
          </div>
        </section>
      )}

      {!hasLocation &&
        !hasDescription &&
        !hasOwner &&
        !data.phone &&
        !data.phone_number &&
        !data.website &&
        !data.email && (
          <EmptySection message="No overview information available." />
        )}
    </div>
  );
}

/* =========================================================
   REVIEWS
========================================================= */

function ReviewsContent({ data }) {
  const statistics = data.statistics || {};

  const reviews = Array.isArray(data.reviews) ? data.reviews : EMPTY_ARRAY;

  const rating = Number(statistics.average_rating) || 0;

  const ratingDistribution = useMemo(() => {
    const distribution = {
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0,
    };

    reviews.forEach((review) => {
      const value = Number(review.rating);

      if (value >= 1 && value <= 5) {
        distribution[Math.round(value)] += 1;
      }
    });

    return distribution;
  }, [reviews]);

  const reviewCount = Number(statistics.review_count) || reviews.length || 0;

  return (
    <div className="sw-place-reviews">
      {/* REVIEW SUMMARY */}

      <div className="sw-reviews-summary">
        <div className="sw-rating-overall">
          <strong>{rating > 0 ? rating.toFixed(1) : "—"}</strong>

          <RatingStars rating={rating} />

          <span>
            {formatNumber(reviewCount)}{" "}
            {reviewCount === 1 ? "review" : "reviews"}
          </span>
        </div>

        <div className="sw-rating-breakdown">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = ratingDistribution[star];

            const percentage =
              reviewCount > 0 ? (count / reviewCount) * 100 : 0;

            return (
              <div className="sw-rating-row" key={star}>
                <span className="sw-rating-number">{star}</span>

                <StarFilled className="sw-rating-row-star" />

                <div className="sw-rating-bar">
                  <span
                    style={{
                      width: `${percentage}%`,
                    }}
                  />
                </div>

                <span className="sw-rating-count">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* REVIEW LIST */}

      {reviews.length > 0 ? (
        <div className="sw-review-list">
          {reviews.map((review) => {
            const name = review.user_name || review.name || "Anonymous";

            return (
              <div className="sw-review-item" key={review.id}>
                <div className="sw-review-header">
                  <div className="sw-review-avatar">{getInitials(name)}</div>

                  <div className="sw-review-user">
                    <strong>{name}</strong>

                    <div className="sw-review-meta">
                      <div className="sw-review-item-stars">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <StarFilled
                            key={star}
                            className={
                              star <= Number(review.rating) ? "filled" : ""
                            }
                          />
                        ))}
                      </div>

                      {review.created_at && (
                        <span className="sw-review-date">
                          {getRelativeDate(review.created_at)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {review.comment && (
                  <p className="sw-review-comment">{review.comment}</p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <EmptySection message="No reviews yet." />
      )}
    </div>
  );
}

/* =========================================================
   ABOUT
========================================================= */

function AboutContent({ data }) {
  const hasBasicInformation =
    data.entity_type_name ||
    data.status_name ||
    data.event_status_name ||
    data.venue_type_name ||
    data.category_name ||
    data.sub_category_name;

  return (
    <div className="sw-place-about">
      {data.description && (
        <section className="sw-place-section">
          <h3>About {data.title}</h3>

          <p className="sw-place-description">{data.description}</p>
        </section>
      )}

      {hasBasicInformation && (
        <section className="sw-place-section">
          <h3>Details</h3>

          <div className="sw-place-about-grid">
            {data.entity_type_name && (
              <AboutItem label="Type" value={data.entity_type_name} />
            )}

            {data.status_name && (
              <AboutItem label="Status" value={data.status_name} />
            )}

            {data.event_status_name && (
              <AboutItem label="Event status" value={data.event_status_name} />
            )}

            {data.venue_type_name && (
              <AboutItem label="Venue" value={data.venue_type_name} />
            )}

            {data.category_name && (
              <AboutItem label="Category" value={data.category_name} />
            )}

            {data.sub_category_name && (
              <AboutItem label="Sub-category" value={data.sub_category_name} />
            )}
          </div>
        </section>
      )}

      {data.created_at && (
        <section className="sw-place-section">
          <h3>Information</h3>

          <div className="sw-place-about-meta">
            <span>Added</span>
            <strong>{formatDate(data.created_at)}</strong>
          </div>

          {data.updated_at && (
            <div className="sw-place-about-meta">
              <span>Last updated</span>
              <strong>{formatDate(data.updated_at)}</strong>
            </div>
          )}
        </section>
      )}

      {!data.description && !hasBasicInformation && !data.created_at && (
        <EmptySection message="No additional information available." />
      )}
    </div>
  );
}

function AboutItem({ label, value }) {
  return (
    <div className="sw-place-about-item">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

/* =========================================================
   EMPTY
========================================================= */

function EmptySection({ message }) {
  return (
    <div className="sw-place-empty-section">
      <InfoCircleOutlined />
      <span>{message}</span>
    </div>
  );
}

/* =========================================================
   SHARED
========================================================= */
function SharedSection({
  shareModalOpen,
  setShareModalOpen,
  shareOptions,
  data,
}) {
  return (
    <>
      <Modal
        open={shareModalOpen}
        onCancel={() => setShareModalOpen(false)}
        footer={null}
        centered
        title="Share this event"
        width={380}
        className="sw-share-modal"
      >
        <div className="sw-share-options">
          {shareOptions.map((option) => (
            <button
              key={option.name}
              type="button"
              className={`sw-share-option sw-share-${option.type}`}
              onClick={async () => {
                if (option.type === "copy") {
                  try {
                    await navigator.clipboard.writeText(
                      `${window.location.origin}/events/${data.slug}`,
                    );

                    message.success("Link copied to clipboard");
                  } catch (error) {
                    message.error("Failed to copy link");
                  }

                  setShareModalOpen(false);
                  return;
                }

                window.open(
                  option.url,
                  "_blank",
                  "noopener,noreferrer,width=600,height=600",
                );

                setShareModalOpen(false);
              }}
            >
              <span className="sw-share-option-icon">{option.icon}</span>

              <span className="sw-share-option-name">{option.name}</span>
            </button>
          ))}
        </div>
      </Modal>
    </>
  );
}

function ReviewSection({
  reviewModalOpen,
  setReviewModalOpen,
  reviewRating,
  setReviewRating,
  reviewComment,
  setReviewComment,
  reviewSubmitting,
  handleSubmitReview,
}) {
  return (
    <>
      <Modal
        open={reviewModalOpen}
        onCancel={() => {
          if (!reviewSubmitting) {
            setReviewModalOpen(false);
          }
        }}
        footer={null}
        centered
        title="Write a review"
        mask={{
          closable: !reviewSubmitting,
        }}
      >
        <div className="sw-review-form">
          <div className="sw-review-rating">
            <div className="sw-review-label">
              How would you rate this place?
            </div>

            <Rate
              value={reviewRating}
              onChange={setReviewRating}
              disabled={reviewSubmitting}
            />

            <span className="sw-review-rating-text">
              {reviewRating === 0
                ? "Select a rating"
                : reviewRating === 1
                  ? "Poor"
                  : reviewRating === 2
                    ? "Fair"
                    : reviewRating === 3
                      ? "Good"
                      : reviewRating === 4
                        ? "Very good"
                        : "Excellent"}
            </span>
          </div>

          <div className="sw-review-comment">
            <div className="sw-review-label">Tell us about your experience</div>

            <Input.TextArea
              value={reviewComment}
              onChange={(event) => setReviewComment(event.target.value)}
              placeholder="What did you like? What could be improved?"
              rows={5}
              maxLength={1000}
              showCount
              disabled={reviewSubmitting}
            />
          </div>

          <div className="sw-review-actions">
            <Button
              onClick={() => setReviewModalOpen(false)}
              disabled={reviewSubmitting}
            >
              Cancel
            </Button>

            <Button
              type="primary"
              loading={reviewSubmitting}
              disabled={!reviewRating || !reviewComment.trim()}
              onClick={handleSubmitReview}
            >
              Submit Review
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

const DIRECTION_MODES = [
  { value: "auto", label: "Car", icon: "bi-car-front" },
  { value: "pedestrian", label: "Walk", icon: "bi-person-walking" },
  { value: "bicycle", label: "Bicycle", icon: "bi-bicycle" },
];

function EventDirections({ data, currentLocation, onRequestDirections }) {
  const dialogRef = useRef(null);
  const [routeError, setRouteError] = useState("");
  const [mode, setMode] = useState("auto");
  const [loading, setLoading] = useState(false);
  const latitude = Number(data.latitude);
  const longitude = Number(data.longitude);
  const valid =
    [data.latitude, data.longitude].every(
      (v) => v != null && String(v).trim() !== "",
    ) &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180;
  const submit = async () => {
    setRouteError("");
    setLoading(true);
    try {
      await onRequestDirections({
        destination: [latitude, longitude],
        title: data.title,
        mode,
      });
      dialogRef.current?.close();
    } catch (error) {
      setRouteError(error.message || "Unable to calculate route");
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <button
        type="button"
        className="sw-event-directions-button"
        disabled={!valid || !onRequestDirections}
        onClick={() => {
          setRouteError("");
          dialogRef.current?.showModal();
        }}
      >
        <i className="bi bi-sign-turn-right" /> Directions
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="sw-directions-title"
        className="sw-native-directions-dialog"
        onCancel={(event) => {
          if (loading) event.preventDefault();
        }}
        style={{
          position: "fixed",
          inset: 0,
          margin: "auto",
          width: "min(360px, calc(100% - 32px))",
          maxHeight: "calc(100dvh - 32px)",
          overflowY: "auto",
          boxSizing: "border-box",
          border: 0,
          borderRadius: 12,
          padding: 20,
          background: "#fff",
          color: "#0b1736",
          boxShadow: "0 12px 40px rgba(0,0,0,.22)",
        }}
      >
        <style>{`.sw-native-directions-dialog::backdrop { background: rgba(0,0,0,.45); }`}</style>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 12,
          }}
        >
          <strong id="sw-directions-title">Get directions</strong>
          <Button
            type="text"
            icon={<CloseOutlined />}
            aria-label="Close directions"
            disabled={loading}
            onClick={() => dialogRef.current?.close()}
          />
        </div>
        <div className="sw-directions-point">
          <i className="bi bi-crosshair" />
          <div>
            <strong>Your current location</strong>
            <small>
              {currentLocation
                ? "Location detected"
                : "Location permission required"}
            </small>
          </div>
        </div>
        <div className="sw-directions-point">
          <EnvironmentOutlined />
          <div>
            <strong>{data.title || "Event location"}</strong>
            <small>{data.address || `${latitude}, ${longitude}`}</small>
          </div>
        </div>
        <div
          className="sw-directions-modes"
          style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}
        >
          {DIRECTION_MODES.map((item) => (
            <button
              key={item.value}
              type="button"
              disabled={loading}
              aria-pressed={mode === item.value}
              className={`sw-directions-mode ${mode === item.value ? "active" : ""}`}
              onClick={() => setMode(item.value)}
            >
              <i className={`bi ${item.icon}`} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <Button
          block
          type="primary"
          size="large"
          icon={<SendOutlined />}
          loading={loading}
          disabled={!valid}
          onClick={submit}
          className="sw-directions-go-button"
          aria-label="Calculate and display route"
        >
          Go
        </Button>
        {routeError && (
          <p role="alert" style={{ color: "#dc2626", marginTop: 10 }}>
            {routeError}
          </p>
        )}
      </dialog>
    </>
  );
}

function eventStatus(data) {
  return (
    {
      15: ["Upcoming", "upcoming"],
      16: ["Ongoing", "ongoing"],
      17: ["Expired", "expired"],
    }[Number(data.event_status_id)] || [
      data.event_status_name || "Status unavailable",
      "unknown",
    ]
  );
}
function eventPricing(data) {
  const pricing = data.pricing || data;
  const prices = (Array.isArray(pricing.prices) ? pricing.prices : []).filter(
    (p) => p.is_active !== false,
  );
  const amounts = prices
    .map((p) => p.amount)
    .filter((v) => v != null && v !== "" && Number.isFinite(Number(v)))
    .map(Number);
  const min =
    pricing.min_price ?? (amounts.length ? Math.min(...amounts) : null);
  const max =
    pricing.max_price ?? (amounts.length ? Math.max(...amounts) : null);
  const money = (value) =>
    `${pricing.currency || ""} ${Number(value).toLocaleString("en-GB", { maximumFractionDigits: 2 })}`.trim();
  const label =
    pricing.pricing_mode === "free"
      ? "Free admission"
      : min == null
        ? "Pricing not available"
        : max != null && Number(min) !== Number(max)
          ? `${money(min)} – ${money(max)}`
          : money(min);
  return { pricing, prices, money, label };
}
function EventPublicSummary({ data }) {
  const [status, tone] = eventStatus(data);
  return (
    <div className="sw-event-public-summary">
      <span className={`sw-event-status ${tone}`}>
        <ClockCircleOutlined /> {status}
      </span>
      <strong>{eventPricing(data).label}</strong>
    </div>
  );
}
function EventScheduleInformation({ data }) {
  const type = data.schedule_type;
  const recurring = type === "recurring" || type === "irregular";
  const now = Date.now();
  const occurrences = [
    data.current_occurrence,
    data.next_occurrence,
    ...(Array.isArray(data.occurrences) ? data.occurrences : []),
  ]
    .filter(
      (o) =>
        o &&
        (!o.status || o.status === "scheduled") &&
        Date.parse(o.end_datetime) > now &&
        Number.isFinite(Date.parse(o.start_datetime)),
    )
    .sort(
      (a, b) => Date.parse(a.start_datetime) - Date.parse(b.start_datetime),
    );
  const current = occurrences.find((o) => Date.parse(o.start_datetime) <= now);
  const next = occurrences.find((o) => Date.parse(o.start_datetime) > now);
  const zone = data.timezone || "Africa/Nairobi";
  const date = (value) => {
    if (!value || !Number.isFinite(Date.parse(value))) return null;
    try {
      return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: zone,
      }).format(new Date(value));
    } catch {
      return formatDate(value) + " " + formatTime(value);
    }
  };
  const range = (label, start, end) => (
    <div className="sw-event-schedule-row">
      <CalendarOutlined />
      <div>
        <strong>{label}</strong>
        <span>{date(start) || "Not specified"}</span>
        {end && <small>Ends {date(end)}</small>}
      </div>
    </div>
  );
  return (
    <section className="sw-place-section">
      <h3>Event schedule</h3>
      <div className="sw-event-schedule-box">
        <span className="sw-event-schedule-type">
          {{
            once: "One-time event",
            recurring: "Recurring event",
            irregular: "Multiple dates",
            permanent: "Permanent experience",
          }[type] || "Event dates"}
        </span>
        {recurring ? (
          <>
            {current &&
              range(
                "Happening now",
                current.start_datetime,
                current.end_datetime,
              )}
            {next ? (
              range("Next occurrence", next.start_datetime, next.end_datetime)
            ) : (
              <small>Next occurrence not available.</small>
            )}
          </>
        ) : type === "permanent" && !data.end_date ? (
          <span>Available on an ongoing basis</span>
        ) : (
          range("Event dates", data.start_date, data.end_date)
        )}
      </div>
    </section>
  );
}
function EventAdmission({ data }) {
  const { pricing, prices, money, label } = eventPricing(data);
  return (
    <section className="sw-place-section">
      <h3>Admission & pricing</h3>
      <div className="sw-event-admission-box">
        <strong>{label}</strong>
        {pricing.pricing_mode !== "free" &&
          prices.map((price, index) => (
            <div className="sw-event-admission-row" key={price.id ?? index}>
              <div>
                <strong>{price.name}</strong>
                {price.description && <small>{price.description}</small>}
              </div>
              <b>
                {price.amount != null && price.amount !== ""
                  ? money(price.amount)
                  : "Not specified"}
              </b>
            </div>
          ))}
      </div>
    </section>
  );
}
