import { useState, useEffect, useCallback } from "react";
import { api } from "../../Utils/api";

function useUpcomingLessons() {
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchLessons = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch all videos, filter for upcoming/scheduled
      const allVideos = await api.getTrainingVideos();
      const now = new Date();
      
      // Filter: published, has videoUrl, future releaseDate, NOT hidden
      const upcomingVideos = allVideos.filter(
        (v) =>
          v.isPublished &&
          v.videoUrl &&
          v.releaseDate &&
          v.hidden !== true &&
          new Date(v.releaseDate) > now
      );
      
      // Transform to lesson format expected by LessonCard
      const transformedLessons = upcomingVideos
        .sort((a, b) => new Date(a.releaseDate) - new Date(b.releaseDate))
        .map((v, index) => ({
          id: v.id,
          title: v.title,
          description: v.description || "No description available",
          sequence: v.lesson ? parseInt(v.lesson.replace(/\D/g, "")) || index + 1 : index + 1,
          status: "upcoming",
          accentColor: v.accentColor || getCourseColor(v.course || v.courseTitle),
          displayOrder: index + 1,
          category: v.course || v.courseTitle,
          releaseDate: v.releaseDate,
          thumbnail: v.thumbnailUrl,
        }));
      
      setLessons(transformedLessons);
    } catch (err) {
      console.error("Failed to fetch upcoming lessons:", err);
      setError(err.message || "Failed to load upcoming lessons");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLessons();
  }, [fetchLessons]);

  return { lessons, loading, error, refetch: fetchLessons };
}

// Course color mapping
function getCourseColor(courseTitle) {
  const colors = {
    "Front Office": "#0757c8",
    "Point of Sale": "#f45135",
    Inventory: "#ef4444",
    Finance: "#06b6d4",
    "General Setup": "#8b5cf6",
    "Application Setup": "#0757c8",
    Banquet: "#ec4899",
    Costing: "#06b6d4",
    "Document Center": "#84cc16",
    "House Keeping": "#f97316",
    Marketing: "#6366f1",
    Budget: "#14b8a6",
    Maintainance: "#ef4444",
    Reports: "#1557D5",
  };
  return colors[courseTitle] || "#0757c8";
}

export default useUpcomingLessons;