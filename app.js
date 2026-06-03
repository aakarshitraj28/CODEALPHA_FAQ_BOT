const faqs = [
  {
    question: "How long does delivery take?",
    answer: "Standard delivery usually takes 3 to 5 business days. Express delivery usually arrives in 1 to 2 business days."
  },
  {
    question: "Can I return an order?",
    answer: "Yes. You can request a return within 7 days of delivery if the item is unused and in its original condition."
  },
  {
    question: "How do I reset my password?",
    answer: "Open the sign-in page, choose Forgot Password, and follow the reset link sent to your registered email address."
  },
  {
    question: "Which payment methods are accepted?",
    answer: "The store accepts UPI, debit cards, credit cards, net banking, and supported digital wallets."
  },
  {
    question: "How can I contact customer support?",
    answer: "You can contact support through live chat, email, or the help center. Most messages receive a reply within 24 hours."
  },
  {
    question: "Is my account information secure?",
    answer: "Yes. Account data is protected with secure browser sessions, encrypted transmission, and strict access controls."
  },
  {
    question: "Can I cancel my order after placing it?",
    answer: "Orders can be cancelled before they are shipped. After shipping, you can start a return request once the item arrives."
  },
  {
    question: "Do you provide order tracking?",
    answer: "Yes. Once the order ships, a tracking link is added to your account and sent to your registered email or phone number."
  }
];

const stopWords = new Set([
  "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "do", "does",
  "for", "from", "how", "i", "in", "is", "it", "my", "of", "on", "or", "the",
  "to", "what", "when", "where", "which", "who", "why", "with", "you", "your"
]);

const chatWindow = document.querySelector("#chatWindow");
const chatForm = document.querySelector("#chatForm");
const questionInput = document.querySelector("#questionInput");
const themeToggle = document.querySelector(".theme-toggle");
const faqList = document.querySelector("#faqList");
const suggestionButtons = document.querySelectorAll("[data-question]");

const tokenize = (text) => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1 && !stopWords.has(token));
};

const vectorize = (tokens) => {
  return tokens.reduce((vector, token) => {
    vector[token] = (vector[token] || 0) + 1;
    return vector;
  }, {});
};

const cosineSimilarity = (leftVector, rightVector) => {
  const terms = new Set([...Object.keys(leftVector), ...Object.keys(rightVector)]);
  let dotProduct = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;

  terms.forEach((term) => {
    const leftValue = leftVector[term] || 0;
    const rightValue = rightVector[term] || 0;
    dotProduct += leftValue * rightValue;
    leftMagnitude += leftValue * leftValue;
    rightMagnitude += rightValue * rightValue;
  });

  if (!leftMagnitude || !rightMagnitude) {
    return 0;
  }

  return dotProduct / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude));
};

const faqVectors = faqs.map((faq) => ({
  ...faq,
  vector: vectorize(tokenize(`${faq.question} ${faq.answer}`))
}));

const findBestFaq = (query) => {
  const queryVector = vectorize(tokenize(query));
  return faqVectors
    .map((faq) => ({
      ...faq,
      score: cosineSimilarity(queryVector, faq.vector)
    }))
    .sort((left, right) => right.score - left.score)[0];
};

const addMessage = (text, sender = "bot") => {
  const message = document.createElement("article");
  message.className = `message ${sender}`;

  const avatar = document.createElement("span");
  avatar.className = "avatar";
  avatar.textContent = sender === "bot" ? "AI" : "You";

  const body = document.createElement("p");
  body.textContent = text;

  message.append(avatar, body);
  chatWindow.append(message);
  chatWindow.scrollTop = chatWindow.scrollHeight;
};

const answerQuestion = (question) => {
  const match = findBestFaq(question);
  const confidence = Math.round((match?.score || 0) * 100);

  if (!match || match.score < 0.12) {
    addMessage("I could not find a strong FAQ match. Try asking about delivery, returns, payments, account access, tracking, or support.");
    return;
  }

  addMessage(`${match.answer} Match confidence: ${confidence}%.`);
};

const submitQuestion = (question) => {
  const cleanQuestion = question.trim();

  if (!cleanQuestion) {
    return;
  }

  addMessage(cleanQuestion, "user");
  questionInput.value = "";

  window.setTimeout(() => {
    answerQuestion(cleanQuestion);
  }, 260);
};

const renderFaqs = () => {
  const fragment = document.createDocumentFragment();

  faqs.slice(0, 6).forEach((faq) => {
    const item = document.createElement("article");
    const title = document.createElement("h3");
    const answer = document.createElement("p");

    title.textContent = faq.question;
    answer.textContent = faq.answer;
    item.append(title, answer);
    fragment.append(item);
  });

  faqList.append(fragment);
};

const setTheme = (theme) => {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark", isDark);
  themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  localStorage.setItem("faq-flow-theme", theme);
};

const savedTheme = localStorage.getItem("faq-flow-theme");
const preferredTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

setTheme(savedTheme || preferredTheme);
renderFaqs();

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  submitQuestion(questionInput.value);
});

suggestionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    submitQuestion(button.dataset.question);
  });
});

themeToggle.addEventListener("click", () => {
  setTheme(document.body.classList.contains("dark") ? "light" : "dark");
});
