const db = connect("mongodb://localhost:27017/blog_system");

print("=== 1. Топ авторів за кількістю постів ===");
printjson(db.posts.aggregate([
  { $match: { status: "published" } },
  {
    $group: {
      _id: "$author.user_id",
      username: { $first: "$author.username" },
      posts_count: { $sum: 1 },
      total_views: { $sum: "$statistics.views" },
      total_likes: { $sum: "$statistics.likes" }
    }
  },
  { $sort: { posts_count: -1, total_views: -1 } },
  { $limit: 10 },
  {
    $project: {
      _id: 0,
      username: 1,
      posts_count: 1,
      total_views: 1,
      total_likes: 1,
      avg_views: { $round: [{ $divide: ["$total_views", "$posts_count"] }, 1] }
    }
  }
]).toArray());

print("=== 2. Популярні категорії ===");
printjson(db.posts.aggregate([
  { $match: { status: "published" } },
  {
    $group: {
      _id: "$category.category_id",
      category_name: { $first: "$category.name" },
      posts_count: { $sum: 1 },
      total_views: { $sum: "$statistics.views" }
    }
  },
  { $sort: { posts_count: -1 } },
  { $limit: 5 },
  { $project: { _id: 0, category_name: 1, posts_count: 1, total_views: 1 } }
]).toArray());

print("=== 3. Статистика коментарів (загальна, середня, по статусах) ===");
printjson(db.posts.aggregate([
  { $unwind: "$comments" },
  {
    $group: {
      _id: "$comments.status",
      count: { $sum: 1 },
      total_likes: { $sum: "$comments.likes" }
    }
  },
  { $sort: { count: -1 } }
]).toArray());

print("=== 4. Пошук за множинними тегами (mongodb + indexes) ===");
printjson(db.posts.find(
  { tags: { $all: ["mongodb", "indexes"] } },
  { title: 1, tags: 1, _id: 0 }
).limit(5).toArray());

print("=== 5. Повнотекстовий пошук ($text) ===");
printjson(db.posts.find(
  { $text: { $search: "індекси оптимізація" } },
  { title: 1, score: { $meta: "textScore" }, _id: 0 }
).sort({ score: { $meta: "textScore" } }).limit(5).toArray());

print("=== 6. Пагінація через агрегаційний pipeline ($facet) ===");
const page = 2, perPage = 5;
printjson(db.posts.aggregate([
  { $match: { status: "published" } },
  { $sort: { published_at: -1, _id: -1 } },
  {
    $facet: {
      items: [
        { $skip: (page - 1) * perPage },
        { $limit: perPage },
        { $project: { title: 1, "author.username": 1, _id: 0 } }
      ],
      total: [{ $count: "count" }]
    }
  }
]).toArray());

print("=== 7. Геопошук найближчих постів біля Гамбурга ===");
printjson(db.posts.aggregate([
  {
    $geoNear: {
      near: { type: "Point", coordinates: [9.9937, 53.5511] },
      distanceField: "distance_meters",
      spherical: true
    }
  },
  { $project: { title: 1, "location.city": 1, distance_km: { $round: [{ $divide: ["$distance_meters", 1000] }, 1] }, _id: 0 } },
  { $limit: 4 }
]).toArray());
