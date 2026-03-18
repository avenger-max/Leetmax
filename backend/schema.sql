-- LeetMax Database Schema
CREATE DATABASE IF NOT EXISTS leetmax CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE leetmax;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(255) DEFAULT NULL,
  xp INT DEFAULT 0,
  level INT DEFAULT 1,
  problems_solved INT DEFAULT 0,
  current_streak INT DEFAULT 0,
  max_streak INT DEFAULT 0,
  last_activity DATE DEFAULT NULL,
  preferred_theme VARCHAR(30) DEFAULT 'dark',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Categories
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  slug VARCHAR(50) UNIQUE NOT NULL,
  icon VARCHAR(10) DEFAULT '📁',
  description TEXT,
  color VARCHAR(7) DEFAULT '#6366f1'
);

-- Problems
CREATE TABLE IF NOT EXISTS problems (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(200) UNIQUE NOT NULL,
  description TEXT NOT NULL,
  difficulty ENUM('easy','medium','hard') NOT NULL DEFAULT 'easy',
  points INT DEFAULT 10,
  category_id INT,
  starter_code_python TEXT,
  starter_code_java TEXT,
  starter_code_cpp TEXT,
  starter_code_js TEXT,
  solution_code TEXT,
  hint TEXT,
  is_debug_challenge BOOLEAN DEFAULT FALSE,
  buggy_code TEXT,
  bug_description TEXT,
  is_story_mission BOOLEAN DEFAULT FALSE,
  story_order INT DEFAULT 0,
  story_title VARCHAR(200),
  story_narrative TEXT,
  time_limit_seconds INT DEFAULT 300,
  created_by INT,
  is_approved BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Test cases
CREATE TABLE IF NOT EXISTS test_cases (
  id INT AUTO_INCREMENT PRIMARY KEY,
  problem_id INT NOT NULL,
  input TEXT NOT NULL,
  expected_output TEXT NOT NULL,
  is_hidden BOOLEAN DEFAULT FALSE,
  order_num INT DEFAULT 0,
  FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
);

-- Submissions
CREATE TABLE IF NOT EXISTS submissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  problem_id INT NOT NULL,
  code TEXT NOT NULL,
  language VARCHAR(20) NOT NULL,
  status ENUM('accepted','wrong_answer','runtime_error','time_limit_exceeded','compilation_error','pending') DEFAULT 'pending',
  runtime_ms INT DEFAULT 0,
  memory_kb INT DEFAULT 0,
  test_cases_passed INT DEFAULT 0,
  total_test_cases INT DEFAULT 0,
  score INT DEFAULT 0,
  correctness_score INT DEFAULT 0,
  efficiency_score INT DEFAULT 0,
  readability_score INT DEFAULT 0,
  time_complexity VARCHAR(50),
  is_time_attack BOOLEAN DEFAULT FALSE,
  time_taken_seconds INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
);

-- Achievements
CREATE TABLE IF NOT EXISTS achievements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(10) DEFAULT '🏆',
  xp_reward INT DEFAULT 0,
  condition_type VARCHAR(50) NOT NULL,
  condition_value INT DEFAULT 1,
  rarity ENUM('common','rare','epic','legendary') DEFAULT 'common'
);

-- User achievements
CREATE TABLE IF NOT EXISTS user_achievements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  achievement_id INT NOT NULL,
  unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_user_achievement (user_id, achievement_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE
);

-- Arena matches
CREATE TABLE IF NOT EXISTS arena_matches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  player1_id INT,
  player2_id INT,
  problem_id INT,
  status ENUM('waiting','active','completed') DEFAULT 'waiting',
  winner_id INT DEFAULT NULL,
  player1_submission_id INT DEFAULT NULL,
  player2_submission_id INT DEFAULT NULL,
  started_at TIMESTAMP NULL,
  completed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (player1_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (player2_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE SET NULL
);

-- User problems tracking (which problems a user has attempted/solved)
CREATE TABLE IF NOT EXISTS user_problems (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  problem_id INT NOT NULL,
  status ENUM('attempted','solved') DEFAULT 'attempted',
  best_runtime_ms INT DEFAULT NULL,
  best_memory_kb INT DEFAULT NULL,
  attempts INT DEFAULT 1,
  solved_at TIMESTAMP NULL,
  UNIQUE KEY unique_user_problem (user_id, problem_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
);

-- Skill map progress
CREATE TABLE IF NOT EXISTS skill_progress (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  skill_name VARCHAR(100) NOT NULL,
  problems_solved INT DEFAULT 0,
  problems_required INT DEFAULT 5,
  is_unlocked BOOLEAN DEFAULT FALSE,
  UNIQUE KEY unique_user_skill (user_id, skill_name),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============ SEED DATA ============

-- Categories
INSERT INTO categories (name, slug, icon, description, color) VALUES
('Algorithms', 'algorithms', '⚡', 'Classic algorithm challenges', '#6366f1'),
('Debugging', 'debugging', '🐛', 'Find and fix bugs in code', '#ef4444'),
('Logic Puzzles', 'logic', '🧩', 'Brain-teasing logic problems', '#f59e0b'),
('Math Puzzles', 'math', '🔢', 'Mathematical problem solving', '#10b981'),
('AI Challenges', 'ai', '🤖', 'Artificial intelligence problems', '#8b5cf6'),
('Optimization', 'optimization', '🚀', 'Optimize code for performance', '#ec4899');

-- Achievements
INSERT INTO achievements (name, description, icon, xp_reward, condition_type, condition_value, rarity) VALUES
('First Blood', 'Solve your first problem', '🎯', 10, 'problems_solved', 1, 'common'),
('Getting Started', 'Solve 5 problems', '🌱', 25, 'problems_solved', 5, 'common'),
('Problem Crusher', 'Solve 10 problems', '💪', 50, 'problems_solved', 10, 'common'),
('Algorithm Master', 'Solve 25 problems', '🧠', 100, 'problems_solved', 25, 'rare'),
('Code Legend', 'Solve 50 problems', '👑', 200, 'problems_solved', 50, 'epic'),
('Bug Hunter', 'Fix 5 debug challenges', '🐛', 50, 'debug_solved', 5, 'rare'),
('Speed Demon', 'Solve a problem in under 2 minutes', '⚡', 30, 'speed_solve', 1, 'rare'),
('Streak Master', 'Maintain a 7-day streak', '🔥', 75, 'streak', 7, 'rare'),
('Unstoppable', 'Maintain a 30-day streak', '💎', 200, 'streak', 30, 'epic'),
('Arena Champion', 'Win 5 arena battles', '⚔️', 100, 'arena_wins', 5, 'epic'),
('Perfectionist', 'Get 100% on all metrics', '✨', 50, 'perfect_score', 1, 'rare'),
('Centurion', 'Solve 100 problems', '🏛️', 500, 'problems_solved', 100, 'legendary');

-- Sample Problems
INSERT INTO problems (title, slug, description, difficulty, points, category_id, starter_code_python, starter_code_java, starter_code_cpp, starter_code_js, time_limit_seconds) VALUES
('Two Sum', 'two-sum',
'## Two Sum\n\nGiven an array of integers `nums` and an integer `target`, return the indices of the two numbers that add up to `target`.\n\nYou may assume that each input has exactly one solution, and you may not use the same element twice.\n\n### Example\n```\nInput: nums = [2, 7, 11, 15], target = 9\nOutput: [0, 1]\nExplanation: nums[0] + nums[1] = 2 + 7 = 9\n```\n\n### Constraints\n- 2 <= nums.length <= 10^4\n- -10^9 <= nums[i] <= 10^9',
'easy', 10, 1,
'def two_sum(nums, target):\n    # Write your solution here\n    pass\n\n# Read input\nnums = list(map(int, input().split()))\ntarget = int(input())\nresult = two_sum(nums, target)\nprint(result[0], result[1])',
'import java.util.*;\npublic class Main {\n    public static int[] twoSum(int[] nums, int target) {\n        // Write your solution here\n        return new int[]{};\n    }\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String[] parts = sc.nextLine().split(" ");\n        int[] nums = new int[parts.length];\n        for(int i=0;i<parts.length;i++) nums[i]=Integer.parseInt(parts[i]);\n        int target = sc.nextInt();\n        int[] res = twoSum(nums, target);\n        System.out.println(res[0] + " " + res[1]);\n    }\n}',
'#include <iostream>\n#include <vector>\n#include <sstream>\nusing namespace std;\n\nvector<int> twoSum(vector<int>& nums, int target) {\n    // Write your solution here\n    return {};\n}\n\nint main() {\n    string line;\n    getline(cin, line);\n    istringstream iss(line);\n    vector<int> nums;\n    int x;\n    while(iss >> x) nums.push_back(x);\n    int target;\n    cin >> target;\n    auto res = twoSum(nums, target);\n    cout << res[0] << " " << res[1] << endl;\n}',
'const readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\nconst lines = [];\nrl.on("line", l => lines.push(l));\nrl.on("close", () => {\n  const nums = lines[0].split(" ").map(Number);\n  const target = parseInt(lines[1]);\n  const result = twoSum(nums, target);\n  console.log(result[0] + " " + result[1]);\n});\n\nfunction twoSum(nums, target) {\n  // Write your solution here\n}',
300),

('Reverse String', 'reverse-string',
'## Reverse String\n\nWrite a function that reverses a string.\n\n### Example\n```\nInput: "hello"\nOutput: "olleh"\n```\n\n### Constraints\n- 1 <= s.length <= 10^5\n- s consists of printable ASCII characters',
'easy', 10, 1,
'def reverse_string(s):\n    # Write your solution here\n    pass\n\ns = input()\nprint(reverse_string(s))',
'import java.util.*;\npublic class Main {\n    public static String reverseString(String s) {\n        // Write your solution here\n        return "";\n    }\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String s = sc.nextLine();\n        System.out.println(reverseString(s));\n    }\n}',
'#include <iostream>\n#include <string>\n#include <algorithm>\nusing namespace std;\n\nstring reverseString(string s) {\n    // Write your solution here\n    return "";\n}\n\nint main() {\n    string s;\n    getline(cin, s);\n    cout << reverseString(s) << endl;\n}',
'const readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\nrl.on("line", (s) => {\n  console.log(reverseString(s));\n  rl.close();\n});\n\nfunction reverseString(s) {\n  // Write your solution here\n}',
300),

('FizzBuzz', 'fizzbuzz',
'## FizzBuzz\n\nGiven an integer `n`, return a string array where:\n- answer[i] == "FizzBuzz" if i is divisible by 3 and 5\n- answer[i] == "Fizz" if i is divisible by 3\n- answer[i] == "Buzz" if i is divisible by 5\n- answer[i] == i (as a string) otherwise\n\nPrint each value on a new line from 1 to n.\n\n### Example\n```\nInput: 15\nOutput:\n1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz\n```',
'easy', 10, 2,
'n = int(input())\nfor i in range(1, n+1):\n    # Write your solution here\n    pass',
'import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        // Write your solution here\n    }\n}',
'#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    // Write your solution here\n}',
'const readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\nrl.on("line", (line) => {\n  const n = parseInt(line);\n  // Write your solution here\n  rl.close();\n});',
300),

('Palindrome Check', 'palindrome-check',
'## Palindrome Check\n\nGiven a string, determine if it is a palindrome.\n\nA palindrome reads the same forward and backward.\n\n### Example\n```\nInput: "racecar"\nOutput: true\n\nInput: "hello"\nOutput: false\n```\n\n### Constraints\n- 1 <= s.length <= 10^5',
'easy', 10, 3,
'def is_palindrome(s):\n    # Write your solution here\n    pass\n\ns = input()\nprint("true" if is_palindrome(s) else "false")',
'import java.util.*;\npublic class Main {\n    public static boolean isPalindrome(String s) {\n        // Write your solution here\n        return false;\n    }\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        System.out.println(isPalindrome(sc.nextLine()));\n    }\n}',
'#include <iostream>\n#include <string>\nusing namespace std;\nbool isPalindrome(string s) {\n    // Write your solution here\n    return false;\n}\nint main() {\n    string s;\n    getline(cin, s);\n    cout << (isPalindrome(s) ? "true" : "false") << endl;\n}',
'const readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\nrl.on("line", (s) => {\n  console.log(isPalindrome(s) ? "true" : "false");\n  rl.close();\n});\nfunction isPalindrome(s) {\n  // Write your solution here\n}',
300),

('Binary Search', 'binary-search',
'## Binary Search\n\nGiven a sorted array of integers and a target value, return the index of the target if found, otherwise return -1.\n\nYou must implement binary search with O(log n) runtime.\n\n### Example\n```\nInput: nums = [-1, 0, 3, 5, 9, 12], target = 9\nOutput: 4\n\nInput: nums = [-1, 0, 3, 5, 9, 12], target = 2\nOutput: -1\n```',
'medium', 30, 1,
'def binary_search(nums, target):\n    # Write your solution here\n    pass\n\nnums = list(map(int, input().split()))\ntarget = int(input())\nprint(binary_search(nums, target))',
'import java.util.*;\npublic class Main {\n    public static int binarySearch(int[] nums, int target) {\n        // Write your solution here\n        return -1;\n    }\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String[] parts = sc.nextLine().split(" ");\n        int[] nums = new int[parts.length];\n        for(int i=0;i<parts.length;i++) nums[i]=Integer.parseInt(parts[i]);\n        int target = sc.nextInt();\n        System.out.println(binarySearch(nums, target));\n    }\n}',
'#include <iostream>\n#include <vector>\n#include <sstream>\nusing namespace std;\nint binarySearch(vector<int>& nums, int target) {\n    // Write your solution here\n    return -1;\n}\nint main() {\n    string line;\n    getline(cin, line);\n    istringstream iss(line);\n    vector<int> nums;\n    int x;\n    while(iss >> x) nums.push_back(x);\n    int target;\n    cin >> target;\n    cout << binarySearch(nums, target) << endl;\n}',
'const readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\nconst lines = [];\nrl.on("line", l => lines.push(l));\nrl.on("close", () => {\n  const nums = lines[0].split(" ").map(Number);\n  const target = parseInt(lines[1]);\n  console.log(binarySearch(nums, target));\n});\nfunction binarySearch(nums, target) {\n  // Write your solution here\n}',
300),

('Maximum Subarray', 'maximum-subarray',
'## Maximum Subarray\n\nGiven an integer array `nums`, find the subarray with the largest sum, and return its sum.\n\n### Example\n```\nInput: [-2, 1, -3, 4, -1, 2, 1, -5, 4]\nOutput: 6\nExplanation: The subarray [4, -1, 2, 1] has the largest sum = 6.\n```\n\n### Constraints\n- 1 <= nums.length <= 10^5\n- -10^4 <= nums[i] <= 10^4',
'medium', 30, 1,
'def max_subarray(nums):\n    # Write your solution here (Kadane''s algorithm)\n    pass\n\nnums = list(map(int, input().split()))\nprint(max_subarray(nums))',
'import java.util.*;\npublic class Main {\n    public static int maxSubArray(int[] nums) {\n        // Write your solution here\n        return 0;\n    }\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String[] parts = sc.nextLine().split(" ");\n        int[] nums = new int[parts.length];\n        for(int i=0;i<parts.length;i++) nums[i]=Integer.parseInt(parts[i]);\n        System.out.println(maxSubArray(nums));\n    }\n}',
'#include <iostream>\n#include <vector>\n#include <sstream>\n#include <climits>\nusing namespace std;\nint maxSubArray(vector<int>& nums) {\n    // Write your solution here\n    return 0;\n}\nint main() {\n    string line;\n    getline(cin, line);\n    istringstream iss(line);\n    vector<int> nums;\n    int x;\n    while(iss >> x) nums.push_back(x);\n    cout << maxSubArray(nums) << endl;\n}',
'const readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\nrl.on("line", (line) => {\n  const nums = line.split(" ").map(Number);\n  console.log(maxSubArray(nums));\n  rl.close();\n});\nfunction maxSubArray(nums) {\n  // Write your solution here\n}',
300),

('Merge Sort', 'merge-sort',
'## Merge Sort\n\nImplement the merge sort algorithm. Given an array of integers, sort them in ascending order using merge sort and print the sorted array.\n\n### Example\n```\nInput: 5 3 8 1 2\nOutput: 1 2 3 5 8\n```\n\n### Constraints\n- 1 <= n <= 10^5',
'medium', 30, 1,
'def merge_sort(arr):\n    # Write your solution here\n    pass\n\narr = list(map(int, input().split()))\nmerge_sort(arr)\nprint(" ".join(map(str, arr)))',
'import java.util.*;\npublic class Main {\n    public static void mergeSort(int[] arr, int l, int r) {\n        // Write your solution here\n    }\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String[] parts = sc.nextLine().split(" ");\n        int[] arr = new int[parts.length];\n        for(int i=0;i<parts.length;i++) arr[i]=Integer.parseInt(parts[i]);\n        mergeSort(arr, 0, arr.length-1);\n        StringBuilder sb = new StringBuilder();\n        for(int i=0;i<arr.length;i++){if(i>0)sb.append(" ");sb.append(arr[i]);}\n        System.out.println(sb);\n    }\n}',
'#include <iostream>\n#include <vector>\n#include <sstream>\nusing namespace std;\nvoid mergeSort(vector<int>& arr, int l, int r) {\n    // Write your solution here\n}\nint main() {\n    string line;\n    getline(cin, line);\n    istringstream iss(line);\n    vector<int> arr;\n    int x;\n    while(iss >> x) arr.push_back(x);\n    mergeSort(arr, 0, arr.size()-1);\n    for(int i=0;i<arr.size();i++){if(i)cout<<" ";cout<<arr[i];}\n    cout<<endl;\n}',
'const readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\nrl.on("line", (line) => {\n  const arr = line.split(" ").map(Number);\n  mergeSort(arr, 0, arr.length-1);\n  console.log(arr.join(" "));\n  rl.close();\n});\nfunction mergeSort(arr, l, r) {\n  // Write your solution here\n}',
300),

('Longest Common Subsequence', 'longest-common-subsequence',
'## Longest Common Subsequence\n\nGiven two strings `text1` and `text2`, return the length of their longest common subsequence.\n\nA subsequence of a string is a new string generated from the original string with some characters (can be none) deleted without changing the relative order.\n\n### Example\n```\nInput: text1 = "abcde", text2 = "ace"\nOutput: 3\nExplanation: The longest common subsequence is "ace".\n```',
'hard', 70, 1,
'def lcs(text1, text2):\n    # Write your solution here\n    pass\n\ntext1 = input()\ntext2 = input()\nprint(lcs(text1, text2))',
'import java.util.*;\npublic class Main {\n    public static int lcs(String t1, String t2) {\n        // Write your solution here\n        return 0;\n    }\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        System.out.println(lcs(sc.nextLine(), sc.nextLine()));\n    }\n}',
'#include <iostream>\n#include <string>\n#include <vector>\nusing namespace std;\nint lcs(string t1, string t2) {\n    // Write your solution here\n    return 0;\n}\nint main() {\n    string t1, t2;\n    getline(cin, t1);\n    getline(cin, t2);\n    cout << lcs(t1, t2) << endl;\n}',
'const readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\nconst lines = [];\nrl.on("line", l => lines.push(l));\nrl.on("close", () => {\n  console.log(lcs(lines[0], lines[1]));\n});\nfunction lcs(t1, t2) {\n  // Write your solution here\n}',
600),

('Graph BFS', 'graph-bfs',
'## Graph BFS - Shortest Path\n\nGiven an unweighted graph with `n` nodes and a list of edges, find the shortest distance from node 0 to node n-1 using BFS.\n\nFirst line: n (nodes) and m (edges)\nNext m lines: two integers u v representing an edge.\n\nPrint the shortest distance, or -1 if no path exists.\n\n### Example\n```\nInput:\n4 4\n0 1\n1 2\n2 3\n0 3\nOutput: 1\n```',
'hard', 70, 1,
'from collections import deque\n\ndef bfs_shortest(n, edges):\n    # Write your solution here\n    pass\n\nline1 = input().split()\nn, m = int(line1[0]), int(line1[1])\nedges = []\nfor _ in range(m):\n    u, v = map(int, input().split())\n    edges.append((u, v))\nprint(bfs_shortest(n, edges))',
'import java.util.*;\npublic class Main {\n    public static int bfsDistance(int n, int[][] edges) {\n        // Write your solution here\n        return -1;\n    }\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt(), m = sc.nextInt();\n        int[][] edges = new int[m][2];\n        for(int i=0;i<m;i++){edges[i][0]=sc.nextInt();edges[i][1]=sc.nextInt();}\n        System.out.println(bfsDistance(n, edges));\n    }\n}',
'#include <iostream>\n#include <vector>\n#include <queue>\nusing namespace std;\nint bfsDistance(int n, vector<pair<int,int>>& edges) {\n    // Write your solution here\n    return -1;\n}\nint main() {\n    int n, m;\n    cin >> n >> m;\n    vector<pair<int,int>> edges(m);\n    for(int i=0;i<m;i++) cin >> edges[i].first >> edges[i].second;\n    cout << bfsDistance(n, edges) << endl;\n}',
'const readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\nconst lines = [];\nrl.on("line", l => lines.push(l));\nrl.on("close", () => {\n  const [n, m] = lines[0].split(" ").map(Number);\n  const edges = [];\n  for(let i=1;i<=m;i++) { const [u,v] = lines[i].split(" ").map(Number); edges.push([u,v]); }\n  console.log(bfsDistance(n, edges));\n});\nfunction bfsDistance(n, edges) {\n  // Write your solution here\n}',
600),

('Fibonacci Sequence', 'fibonacci',
'## Fibonacci Sequence\n\nGiven a number `n`, print the nth Fibonacci number.\n\nThe Fibonacci sequence: 0, 1, 1, 2, 3, 5, 8, 13, 21, ...\n\n### Example\n```\nInput: 6\nOutput: 8\n```\n\n### Constraints\n- 0 <= n <= 40',
'easy', 10, 4,
'def fibonacci(n):\n    # Write your solution here\n    pass\n\nn = int(input())\nprint(fibonacci(n))',
'import java.util.*;\npublic class Main {\n    public static int fibonacci(int n) {\n        // Write your solution here\n        return 0;\n    }\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        System.out.println(fibonacci(sc.nextInt()));\n    }\n}',
'#include <iostream>\nusing namespace std;\nint fibonacci(int n) {\n    // Write your solution here\n    return 0;\n}\nint main() {\n    int n;\n    cin >> n;\n    cout << fibonacci(n) << endl;\n}',
'const readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\nrl.on("line", (line) => {\n  console.log(fibonacci(parseInt(line)));\n  rl.close();\n});\nfunction fibonacci(n) {\n  // Write your solution here\n}',
300);

-- Debug challenge problems
INSERT INTO problems (title, slug, description, difficulty, points, category_id, is_debug_challenge, buggy_code, bug_description, starter_code_python, starter_code_java, starter_code_cpp, starter_code_js, time_limit_seconds) VALUES
('Fix the Loop', 'fix-the-loop',
'## Debug: Fix the Loop\n\nThe following code has a bug. It should print numbers from 1 to n, but it has an off-by-one error.\n\nFind and fix the bug!\n\n### Expected Output for n=5\n```\n1\n2\n3\n4\n5\n```',
'easy', 15, 2, TRUE,
'# Bug: range should be (1, n+1)\nfor i in range(1, n):\n    print(i)',
'The loop range upper bound is wrong, causing it to miss the last number.',
'n = int(input())\n# Fix the bug below\nfor i in range(1, n):\n    print(i)',
'import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        // Fix the bug below\n        for(int i=1; i<n; i++) {\n            System.out.println(i);\n        }\n    }\n}',
'#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    // Fix the bug below\n    for(int i=1; i<n; i++) {\n        cout << i << endl;\n    }\n}',
'const readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\nrl.on("line", (line) => {\n  const n = parseInt(line);\n  // Fix the bug below\n  for(let i=1; i<n; i++) {\n    console.log(i);\n  }\n  rl.close();\n});',
300),

('Fix the Sum', 'fix-the-sum',
'## Debug: Fix the Sum\n\nThis code should calculate the sum of all elements in an array, but it gives wrong results.\n\nFind and fix the bug!\n\n### Example\n```\nInput: 1 2 3 4 5\nOutput: 15\n```',
'easy', 15, 2, TRUE,
'# Bug: should start sum at 0, not 1\ntotal = 1\nfor x in arr:\n    total += x',
'The sum variable is initialized to 1 instead of 0.',
'arr = list(map(int, input().split()))\n# Fix the bug below\ntotal = 1\nfor x in arr:\n    total += x\nprint(total)',
'import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String[] parts = sc.nextLine().split(" ");\n        // Fix the bug below\n        int total = 1;\n        for(String p : parts) total += Integer.parseInt(p);\n        System.out.println(total);\n    }\n}',
'#include <iostream>\n#include <sstream>\nusing namespace std;\nint main() {\n    string line;\n    getline(cin, line);\n    istringstream iss(line);\n    // Fix the bug below\n    int total = 1, x;\n    while(iss >> x) total += x;\n    cout << total << endl;\n}',
'const readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\nrl.on("line", (line) => {\n  const arr = line.split(" ").map(Number);\n  // Fix the bug below\n  let total = 1;\n  for(const x of arr) total += x;\n  console.log(total);\n  rl.close();\n});',
300);

-- Story mode problems
INSERT INTO problems (title, slug, description, difficulty, points, category_id, is_story_mission, story_order, story_title, story_narrative, starter_code_python, starter_code_java, starter_code_cpp, starter_code_js, time_limit_seconds) VALUES
('Escape the Maze', 'escape-the-maze',
'## Mission 1: Escape the Maze\n\nYou are trapped in a maze! Find the shortest path from the entrance (top-left) to the exit (bottom-right).\n\nGiven a grid where 0 = path and 1 = wall, find the shortest path length. Return -1 if no path exists.\n\nFirst line: rows cols\nNext lines: the grid\n\n### Example\n```\nInput:\n3 3\n0 0 0\n1 1 0\n0 0 0\nOutput: 5\n```',
'medium', 40, 1, TRUE, 1, '🏰 Escape the Maze',
'You wake up in a dark dungeon. The walls shift and change. You must find the shortest path to escape before the maze closes in on you!',
'from collections import deque\n\ndef escape_maze(grid, rows, cols):\n    # Write your solution here\n    pass\n\nrc = input().split()\nrows, cols = int(rc[0]), int(rc[1])\ngrid = []\nfor _ in range(rows):\n    grid.append(list(map(int, input().split())))\nprint(escape_maze(grid, rows, cols))',
'import java.util.*;\npublic class Main {\n    public static int escapeMaze(int[][] grid) {\n        // Write your solution here\n        return -1;\n    }\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int r = sc.nextInt(), c = sc.nextInt();\n        int[][] grid = new int[r][c];\n        for(int i=0;i<r;i++) for(int j=0;j<c;j++) grid[i][j]=sc.nextInt();\n        System.out.println(escapeMaze(grid));\n    }\n}',
'#include <iostream>\n#include <vector>\n#include <queue>\nusing namespace std;\nint escapeMaze(vector<vector<int>>& grid) {\n    // Write your solution here\n    return -1;\n}\nint main() {\n    int r, c;\n    cin >> r >> c;\n    vector<vector<int>> grid(r, vector<int>(c));\n    for(int i=0;i<r;i++) for(int j=0;j<c;j++) cin >> grid[i][j];\n    cout << escapeMaze(grid) << endl;\n}',
'const readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\nconst lines = [];\nrl.on("line", l => lines.push(l));\nrl.on("close", () => {\n  const [r,c] = lines[0].split(" ").map(Number);\n  const grid = [];\n  for(let i=1;i<=r;i++) grid.push(lines[i].split(" ").map(Number));\n  console.log(escapeMaze(grid));\n});\nfunction escapeMaze(grid) {\n  // Write your solution here\n}',
600),

('Crack the Vault', 'crack-the-vault',
'## Mission 2: Crack the Vault\n\nYou''ve found a mysterious vault with a combination lock. The lock has n digits, and you must find the minimum number of coins to make a target amount.\n\nGiven denominations of coins and a target amount, find the minimum number of coins needed. Return -1 if impossible.\n\n### Example\n```\nInput:\n1 5 10 25\n30\nOutput: 2\nExplanation: 25 + 5 = 30 (2 coins)\n```',
'hard', 80, 1, TRUE, 2, '🔐 Crack the Vault',
'Deep inside the dungeon, you find a treasure vault. The lock requires solving a dynamic programming challenge. Can you crack it?',
'def crack_vault(coins, amount):\n    # Write your solution here\n    pass\n\ncoins = list(map(int, input().split()))\namount = int(input())\nprint(crack_vault(coins, amount))',
'import java.util.*;\npublic class Main {\n    public static int crackVault(int[] coins, int amount) {\n        // Write your solution here\n        return -1;\n    }\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String[] parts = sc.nextLine().split(" ");\n        int[] coins = new int[parts.length];\n        for(int i=0;i<parts.length;i++) coins[i]=Integer.parseInt(parts[i]);\n        int amount = sc.nextInt();\n        System.out.println(crackVault(coins, amount));\n    }\n}',
'#include <iostream>\n#include <vector>\n#include <sstream>\n#include <climits>\nusing namespace std;\nint crackVault(vector<int>& coins, int amount) {\n    // Write your solution here\n    return -1;\n}\nint main() {\n    string line;\n    getline(cin, line);\n    istringstream iss(line);\n    vector<int> coins;\n    int x;\n    while(iss >> x) coins.push_back(x);\n    int amount;\n    cin >> amount;\n    cout << crackVault(coins, amount) << endl;\n}',
'const readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\nconst lines = [];\nrl.on("line", l => lines.push(l));\nrl.on("close", () => {\n  const coins = lines[0].split(" ").map(Number);\n  const amount = parseInt(lines[1]);\n  console.log(crackVault(coins, amount));\n});\nfunction crackVault(coins, amount) {\n  // Write your solution here\n}',
600);

-- Test cases for all problems
INSERT INTO test_cases (problem_id, input, expected_output, is_hidden, order_num) VALUES
-- Two Sum
(1, '2 7 11 15\n9', '0 1', FALSE, 1),
(1, '3 2 4\n6', '1 2', FALSE, 2),
(1, '3 3\n6', '0 1', TRUE, 3),
-- Reverse String
(2, 'hello', 'olleh', FALSE, 1),
(2, 'world', 'dlrow', FALSE, 2),
(2, 'a', 'a', TRUE, 3),
(2, 'racecar', 'racecar', TRUE, 4),
-- FizzBuzz
(3, '5', '1\n2\nFizz\n4\nBuzz', FALSE, 1),
(3, '15', '1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz', FALSE, 2),
(3, '1', '1', TRUE, 3),
-- Palindrome
(4, 'racecar', 'true', FALSE, 1),
(4, 'hello', 'false', FALSE, 2),
(4, 'a', 'true', TRUE, 3),
(4, 'abba', 'true', TRUE, 4),
-- Binary Search
(5, '-1 0 3 5 9 12\n9', '4', FALSE, 1),
(5, '-1 0 3 5 9 12\n2', '-1', FALSE, 2),
(5, '1\n1', '0', TRUE, 3),
-- Maximum Subarray
(6, '-2 1 -3 4 -1 2 1 -5 4', '6', FALSE, 1),
(6, '1', '1', FALSE, 2),
(6, '5 4 -1 7 8', '23', TRUE, 3),
-- Merge Sort
(7, '5 3 8 1 2', '1 2 3 5 8', FALSE, 1),
(7, '1', '1', FALSE, 2),
(7, '3 1 2 3 1', '1 1 2 3 3', TRUE, 3),
-- LCS
(8, 'abcde\nace', '3', FALSE, 1),
(8, 'abc\nabc', '3', FALSE, 2),
(8, 'abc\ndef', '0', TRUE, 3),
-- BFS
(9, '4 4\n0 1\n1 2\n2 3\n0 3', '1', FALSE, 1),
(9, '3 2\n0 1\n1 2', '2', FALSE, 2),
(9, '2 0', '-1', TRUE, 3),
-- Fibonacci
(10, '6', '8', FALSE, 1),
(10, '0', '0', FALSE, 2),
(10, '10', '55', TRUE, 3),
-- Fix the Loop
(11, '5', '1\n2\n3\n4\n5', FALSE, 1),
(11, '3', '1\n2\n3', FALSE, 2),
(11, '1', '1', TRUE, 3),
-- Fix the Sum
(12, '1 2 3 4 5', '15', FALSE, 1),
(12, '10', '10', FALSE, 2),
(12, '0 0 0', '0', TRUE, 3),
-- Escape the Maze
(13, '3 3\n0 0 0\n1 1 0\n0 0 0', '5', FALSE, 1),
(13, '2 2\n0 0\n0 0', '3', TRUE, 2),
-- Crack the Vault
(14, '1 5 10 25\n30', '2', FALSE, 1),
(14, '2\n3', '-1', FALSE, 2),
(14, '1 2 5\n11', '3', TRUE, 3);
