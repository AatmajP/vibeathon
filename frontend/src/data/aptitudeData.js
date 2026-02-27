export const aptitudeTopics = [
  {
    id: "quantitative",
    title: "Quantitative Aptitude",
    icon: "Calculator",
    color: "#00F0FF",
    description: "Master numbers, percentages, ratios, and mathematical reasoning",
    videos: [
      { title: "Speed Math Tricks for Aptitude", url: "https://www.youtube.com/embed/dQw4w9WgXcQ", duration: "15:30" },
      { title: "Percentage Problems Masterclass", url: "https://www.youtube.com/embed/LXb3EKWsInQ", duration: "22:10" },
      { title: "Profit & Loss Complete Guide", url: "https://www.youtube.com/embed/8aGhZQkoFbQ", duration: "18:45" },
      { title: "Time & Work Shortcuts", url: "https://www.youtube.com/embed/ZbZSe6N_BXs", duration: "20:00" },
    ],
    quizTopics: ["Percentages", "Profit & Loss", "Time & Work", "Ratios"]
  },
  {
    id: "logical",
    title: "Logical Reasoning",
    icon: "Brain",
    color: "#7000FF",
    description: "Sharpen analytical thinking and pattern recognition",
    videos: [
      { title: "Blood Relations - Complete Guide", url: "https://www.youtube.com/embed/dQw4w9WgXcQ", duration: "16:20" },
      { title: "Seating Arrangement Tricks", url: "https://www.youtube.com/embed/LXb3EKWsInQ", duration: "24:00" },
      { title: "Coding-Decoding Patterns", url: "https://www.youtube.com/embed/8aGhZQkoFbQ", duration: "12:45" },
      { title: "Syllogisms Made Easy", url: "https://www.youtube.com/embed/ZbZSe6N_BXs", duration: "19:30" },
    ],
    quizTopics: ["Blood Relations", "Seating Arrangement", "Coding-Decoding", "Syllogisms"]
  },
  {
    id: "verbal",
    title: "Verbal Ability",
    icon: "BookOpen",
    color: "#00FF94",
    description: "Improve vocabulary, grammar, and reading comprehension",
    videos: [
      { title: "Grammar Rules for Placement", url: "https://www.youtube.com/embed/dQw4w9WgXcQ", duration: "20:00" },
      { title: "Reading Comprehension Strategy", url: "https://www.youtube.com/embed/LXb3EKWsInQ", duration: "17:30" },
      { title: "Vocabulary Building Techniques", url: "https://www.youtube.com/embed/8aGhZQkoFbQ", duration: "14:15" },
      { title: "Para Jumbles & Sentence Correction", url: "https://www.youtube.com/embed/ZbZSe6N_BXs", duration: "21:00" },
    ],
    quizTopics: ["Grammar", "Reading Comprehension", "Vocabulary", "Sentence Correction"]
  },
  {
    id: "data",
    title: "Data Interpretation",
    icon: "BarChart3",
    color: "#FFD600",
    description: "Learn to analyze charts, graphs, and data sets efficiently",
    videos: [
      { title: "Bar & Line Graph Analysis", url: "https://www.youtube.com/embed/dQw4w9WgXcQ", duration: "18:00" },
      { title: "Pie Chart Problem Solving", url: "https://www.youtube.com/embed/LXb3EKWsInQ", duration: "15:45" },
      { title: "Table-Based Data Questions", url: "https://www.youtube.com/embed/8aGhZQkoFbQ", duration: "22:30" },
      { title: "Caselets & Mixed DI Sets", url: "https://www.youtube.com/embed/ZbZSe6N_BXs", duration: "25:00" },
    ],
    quizTopics: ["Bar Graphs", "Pie Charts", "Data Tables", "Caselets"]
  },
];

export const languages = [
  { id: 71, name: "Python", label: "Python 3", monacoId: "python" },
  { id: 62, name: "Java", label: "Java", monacoId: "java" },
  { id: 54, name: "C++", label: "C++ 17", monacoId: "cpp" },
  { id: 63, name: "JavaScript", label: "JavaScript", monacoId: "javascript" },
];

export const defaultCode = {
  71: `# Python 3\ndef solution():\n    # Write your code here\n    n = int(input())\n    print(n * 2)\n\nsolution()`,
  62: `// Java\nimport java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        System.out.println(n * 2);\n    }\n}`,
  54: `// C++ 17\n#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    cout << n * 2 << endl;\n    return 0;\n}`,
  63: `// JavaScript (Node.js)\nconst readline = require('readline');\nconst rl = readline.createInterface({ input: process.stdin });\nrl.on('line', (line) => {\n    const n = parseInt(line);\n    console.log(n * 2);\n});`,
};
