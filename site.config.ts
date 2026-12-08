interface Experience {
  period: string;
  title: string;
  description?: string;
}

export const siteName = "折间";
// 页脚「关于本站」链接到这件作品。填写作品的永久链接标识。
export const siteWork = "fold-journal";

export const profile = {
  name: "少年漫症候群/155TuT",
  introduction: "我在这里整理设计与代码作品，写文章，也用影集记录路上的风景。",
  experience: [] as Experience[],
  featuredWorks: [siteWork],
  email: "zhiyiwang155tut@gmail.com",
};

export const contactEmail = (import.meta.env.PUBLIC_CONTACT_EMAIL || profile.email).trim();
