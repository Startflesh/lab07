const db = connect("mongodb://localhost:27017/blog_system");

const roles = ["admin", "author", "reader"];
const users = [];

for (let i = 0; i < 20; i++) {
  users.push({
    username: `user${i + 1}`,
    email: `user${i + 1}@blog.com`,
    password_hash: "$2b$10$" + "x".repeat(53),
    role: roles[i % roles.length],
    profile: {
      full_name: `Користувач ${i + 1}`,
      bio: `Біографія користувача ${i + 1}`,
      avatar_url: `https://api.dicebear.com/9.x/avataaars/svg?seed=${i + 1}`,
      website: i % 3 === 0 ? `https://user${i + 1}.com` : null
    },
    statistics: { posts_count: 0, comments_count: 0 },
    created_at: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
    last_login: new Date(),
    status: "active"
  });
}

db.users.insertMany(users);

const categoriesData = [
  { name: "Веброзробка", slug: "web-development", description: "Статті про веброзробку та фронтенд" },
  { name: "Мобільні додатки", slug: "mobile-apps", description: "Розробка мобільних застосунків" },
  { name: "Бази даних", slug: "databases", description: "NoSQL та реляційні бази даних" },
  { name: "DevOps", slug: "devops", description: "Автоматизація, контейнери та CI/CD" },
  { name: "Штучний інтелект", slug: "ai", description: "Машинне навчання та аналіз даних" },
  { name: "Хмарні технології", slug: "cloud", description: "Хмарна інфраструктура та сервіси" },
  { name: "Безпека", slug: "security", description: "Кібербезпека та захист інформації" },
  { name: "UX/UI", slug: "ux-ui", description: "Проєктування інтерфейсів та досвід користувача" },
  { name: "Архітектура ПЗ", slug: "architecture", description: "Патерни та архітектурні рішення" },
  { name: "Тестування", slug: "testing", description: "Автотести та якість коду" }
].map((cat) => ({
  ...cat,
  created_at: new Date(),
  statistics: { posts_count: 0 }
}));

db.categories.insertMany(categoriesData);

const authors = db.users.find({ role: "author" }).toArray();
const categoryDocs = db.categories.find().toArray();
const allUsers = db.users.find().toArray();

const tagPool = ["mongodb", "nosql", "javascript", "nodejs", "docker", "api", "indexes", "aggregation", "react", "testing"];
const cities = [
  { name: "Луцьк", coords: [25.3254, 50.7472] },
  { name: "Київ", coords: [30.5234, 50.4501] },
  { name: "Львів", coords: [24.0316, 49.842] },
  { name: "Гамбург", coords: [9.9937, 53.5511] },
  { name: "Ганновер", coords: [9.732, 52.3759] }
];

const postsToInsert = [];
for (let i = 0; i < 55; i++) {
  const author = authors[i % authors.length];
  const category = categoryDocs[i % categoryDocs.length];
  const createdDate = new Date(Date.now() - (55 - i) * 2 * 24 * 60 * 60 * 1000);
  const tags = [
    tagPool[i % tagPool.length],
    tagPool[(i + 2) % tagPool.length]
  ];
  if (i % 3 === 0) tags.push("performance");

  const geo = cities[i % cities.length];
  const likes = 10 + ((i * 7) % 90);
  const dislikes = i % 11;

  postsToInsert.push({
    title: `Стаття ${i + 1}: Оптимізація та архітектура ${category.name}`,
    slug: `article-${i + 1}-${category.slug}`,
    content: `Детальний розбір теми "${category.name}" у статті ${i + 1}. Розглядаємо індекси, агрегації, кешування та стабільність застосунку в реальних навантаженнях.`,
    excerpt: `Короткий огляд статті ${i + 1} з розділу ${category.name}`,
    author: {
      user_id: author._id,
      username: author.username,
      avatar_url: author.profile.avatar_url
    },
    category: {
      category_id: category._id,
      name: category.name
    },
    tags,
    featured_image: `https://picsum.photos/800/400?random=${i + 10}`,
    status: "published",
    comments: [],
    ratings: {
      likes,
      dislikes,
      score: likes - dislikes
    },
    versions: [
      {
        version: 1,
        title: `Стаття ${i + 1}: Чернетка`,
        edited_at: new Date(createdDate.getTime() - 3600 * 1000),
        editor: author.username
      },
      {
        version: 2,
        title: `Стаття ${i + 1}: Оптимізація та архітектура ${category.name}`,
        edited_at: createdDate,
        editor: author.username
      }
    ],
    location: {
      type: "Point",
      coordinates: geo.coords,
      city: geo.name
    },
    statistics: {
      views: 120 + i * 25,
      likes,
      dislikes,
      comments_count: 0
    },
    created_at: createdDate,
    updated_at: createdDate,
    published_at: createdDate
  });
}

db.posts.insertMany(postsToInsert);

const insertedPosts = db.posts.find().toArray();
let totalComments = 0;
const statuses = ["approved", "approved", "approved", "pending", "rejected"];

insertedPosts.forEach((post, idx) => {
  const countForPost = 4 + (idx % 3); // 4..6 коментарів на пост -> ~275 коментарів загалом
  const comments = [];

  for (let c = 0; c < countForPost; c++) {
    const commenter = allUsers[(idx + c) % allUsers.length];
    const commentStatus = statuses[(idx + c) % statuses.length];
    const replies = c === 0 ? [
      {
        reply_id: new ObjectId(),
        author: { user_id: post.author.user_id, username: post.author.username },
        text: `Дякую за коментар ${commenter.username}, додав уточнення у текст.`,
        created_at: new Date(post.created_at.getTime() + 7200 * 1000),
        status: "approved"
      }
    ] : [];

    comments.push({
      comment_id: new ObjectId(),
      author: {
        user_id: commenter._id,
        username: commenter.username
      },
      text: `Коментар ${c + 1} до посту "${post.title}". Цікаві практичні приклади.`,
      created_at: new Date(post.created_at.getTime() + (c + 1) * 3600 * 1000),
      status: commentStatus,
      likes: (c + 1) * 3,
      replies
    });
  }

  totalComments += comments.length;
  db.posts.updateOne(
    { _id: post._id },
    {
      $set: { comments },
      $inc: { "statistics.comments_count": comments.length }
    }
  );
});

printjson({
  users: db.users.countDocuments(),
  categories: db.categories.countDocuments(),
  posts: db.posts.countDocuments(),
  totalComments
});
