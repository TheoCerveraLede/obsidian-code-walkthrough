// src/templates.ts

export const BINARY_SEARCH_TEMPLATE = `\`\`\`walkthrough
lang: python
title: Binary Search
---code---
def binary_search(arr, target):
    l, r = 0, len(arr) - 1
    while l <= r:
        mid = (l + r) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            l = mid + 1
        else:
            r = mid - 1
    return -1
---steps---
- line: 2
  badge: Init
  vars: { l: 0, r: 5, target: 23 }
  array:
    name: arr
    values: [2, 8, 14, 23, 31, 42]
    pointers: { l: 0, r: 5 }
  note: Initialize left and right boundaries across the sorted array.
- line: 4
  badge: Midpoint
  vars: { l: 0, r: 5, mid: 2, target: 23 }
  array:
    name: arr
    values: [2, 8, 14, 23, 31, 42]
    pointers: { l: 0, mid: 2, r: 5 }
    highlight: [2]
  note: Compute mid = (0 + 5) // 2 = 2. Inspect arr[2] = 14.
- line: 8
  badge: Narrow Right
  vars: { l: 3, r: 5, mid: 2, target: 23 }
  array:
    name: arr
    values: [2, 8, 14, 23, 31, 42]
    pointers: { l: 3, r: 5 }
    dimmed: [0, 1, 2]
  note: Since 14 < 23, discard the left half and set l = mid + 1 = 3.
- line: 4
  badge: Midpoint
  vars: { l: 3, r: 5, mid: 4, target: 23 }
  array:
    name: arr
    values: [2, 8, 14, 23, 31, 42]
    pointers: { l: 3, mid: 4, r: 5 }
    highlight: [4]
    dimmed: [0, 1, 2]
  note: Compute mid = (3 + 5) // 2 = 4. Inspect arr[4] = 31.
- line: 10
  badge: Narrow Left
  vars: { l: 3, r: 3, mid: 4, target: 23 }
  array:
    name: arr
    values: [2, 8, 14, 23, 31, 42]
    pointers: { l: 3, r: 3 }
    dimmed: [0, 1, 2, 4, 5]
  note: Since 31 > 23, discard the right half and set r = mid - 1 = 3.
- line: 6
  badge: Found!
  vars: { l: 3, r: 3, mid: 3, target: 23 }
  array:
    name: arr
    values: [2, 8, 14, 23, 31, 42]
    pointers: { mid: 3 }
    found: [3]
    dimmed: [0, 1, 2, 4, 5]
  output: "Found target 23 at index 3"
  note: arr[3] == 23! Return index 3.
\`\`\`
`;

export const BFS_GRAPH_TEMPLATE = `\`\`\`walkthrough
lang: python
title: Breadth-First Search (BFS)
---code---
def bfs(graph, start):
    queue = deque([start])
    visited = {start}
    while queue:
        node = queue.popleft()
        for nbr in graph[node]:
            if nbr not in visited:
                visited.add(nbr)
                queue.append(nbr)
---steps---
- line: 3
  badge: Init
  vars: { start: A, visited: ["A"] }
  queue:
    name: queue
    items: ["A"]
    action: enqueue A
  graph:
    name: graph
    nodes:
      - { id: A, x: 70, y: 110, state: queued }
      - { id: B, x: 185, y: 50, state: default }
      - { id: C, x: 185, y: 170, state: default }
      - { id: D, x: 325, y: 110, state: default }
    edges:
      - { from: A, to: B }
      - { from: A, to: C }
      - { from: B, to: D }
      - { from: C, to: D }
  note: Start BFS at node A, mark it visited, and push it into the queue.
- line: 5
  badge: Dequeue A
  vars: { node: A, visited: ["A"] }
  queue:
    name: queue
    items: []
    action: popleft → A
  graph:
    name: graph
    nodes:
      - { id: A, x: 70, y: 110, state: current }
      - { id: B, x: 185, y: 50, state: default }
      - { id: C, x: 185, y: 170, state: default }
      - { id: D, x: 325, y: 110, state: default }
    edges:
      - { from: A, to: B, state: active }
      - { from: A, to: C, state: active }
      - { from: B, to: D }
      - { from: C, to: D }
  output: ["Visited A"]
  note: Pop A from the front of the queue and inspect its neighbors B and C.
- line: 9
  badge: Enqueue B, C
  vars: { node: A, visited: ["A", "B", "C"] }
  queue:
    name: queue
    items: ["B", "C"]
    action: enqueue B, C
  graph:
    name: graph
    nodes:
      - { id: A, x: 70, y: 110, state: visited }
      - { id: B, x: 185, y: 50, state: queued }
      - { id: C, x: 185, y: 170, state: queued }
      - { id: D, x: 325, y: 110, state: default }
    edges:
      - { from: A, to: B, state: visited }
      - { from: A, to: C, state: visited }
      - { from: B, to: D }
      - { from: C, to: D }
  output: ["Visited A"]
  note: Both B and C are unvisited, so mark them visited and enqueue them.
- line: 5
  badge: Visit B → D
  vars: { node: B, visited: ["A", "B", "C", "D"] }
  queue:
    name: queue
    items: ["C", "D"]
    action: pop B, push D
  graph:
    name: graph
    nodes:
      - { id: A, x: 70, y: 110, state: visited }
      - { id: B, x: 185, y: 50, state: current }
      - { id: C, x: 185, y: 170, state: queued }
      - { id: D, x: 325, y: 110, state: queued }
    edges:
      - { from: A, to: B, state: visited }
      - { from: A, to: C, state: visited }
      - { from: B, to: D, state: active }
      - { from: C, to: D }
  output: ["Visited A", "Visited B"]
  note: Dequeue B and discover node D.
- line: 4
  badge: Done
  vars: { node: D, visited: ["A", "B", "C", "D"] }
  queue:
    name: queue
    items: []
    action: queue empty
  graph:
    name: graph
    nodes:
      - { id: A, x: 70, y: 110, state: path }
      - { id: B, x: 185, y: 50, state: path }
      - { id: C, x: 185, y: 170, state: visited }
      - { id: D, x: 325, y: 110, state: path }
    edges:
      - { from: A, to: B, state: path }
      - { from: A, to: C, state: visited }
      - { from: B, to: D, state: path }
      - { from: C, to: D, state: visited }
  output: ["Visited A", "Visited B", "Visited C", "Visited D"]
  note: Queue is empty — shortest-hop traversal complete!
\`\`\`
`;

export const REVERSE_LINKED_LIST_TEMPLATE = `\`\`\`walkthrough
lang: typescript
title: Reverse Linked List
---code---
function reverseList(head: ListNode | null) {
  let prev = null;
  let curr = head;
  while (curr !== null) {
    const next = curr.next;
    curr.next = prev;
    prev = curr;
    curr = next;
  }
  return prev;
}
---steps---
- line: 3
  badge: Init
  vars: { prev: null, curr: 10 }
  linkedList:
    name: list
    nodes: [10, 20, 30]
    pointers: { prev: -1, curr: 0 }
    highlight: [0]
  note: Start with prev = null and curr pointing to the head node (10).
- line: 5
  badge: Save Next
  vars: { prev: null, curr: 10, next: 20 }
  linkedList:
    name: list
    nodes: [10, 20, 30]
    pointers: { prev: -1, curr: 0, next: 1 }
    highlight: [0, 1]
  note: Save curr.next (20) before reversing the link.
- line: 7
  badge: Advance
  vars: { prev: 10, curr: 20 }
  linkedList:
    name: list
    nodes: [10, 20, 30]
    pointers: { prev: 0, curr: 1 }
    found: [0]
    highlight: [1]
  note: Node 10 now points backward; move prev and curr forward.
- line: 10
  badge: Reversed
  vars: { prev: 30, curr: null }
  linkedList:
    name: list
    nodes: [10, 20, 30]
    pointers: { prev: 2, curr: 3 }
    found: [0, 1, 2]
    reversed: true
  note: Loop terminates when curr becomes null; return prev (30) as new head.
\`\`\`
`;

export const BALANCED_PARENS_STACK_TEMPLATE = `\`\`\`walkthrough
lang: python
title: Valid Parentheses (Stack)
---code---
def is_valid(s):
    stack = []
    pairs = {")": "(", "]": "[", "}": "{"}
    for ch in s:
        if ch in "([{":
            stack.append(ch)
        elif not stack or stack.pop() != pairs[ch]:
            return False
    return len(stack) == 0
---steps---
- line: 6
  badge: Push '('
  vars: { ch: "(", idx: 0 }
  array:
    name: input
    values: ["(", "[", "]", ")"]
    pointers: { ch: 0 }
    highlight: [0]
  stack:
    name: stack
    items: ["("]
    action: push "("
  note: Opening bracket '(' is pushed onto the stack.
- line: 6
  badge: Push '['
  vars: { ch: "[", idx: 1 }
  array:
    name: input
    values: ["(", "[", "]", ")"]
    pointers: { ch: 1 }
    highlight: [1]
    dimmed: [0]
  stack:
    name: stack
    items: ["(", "["]
    action: push "["
  note: Opening bracket '[' is pushed on top of '('.
- line: 7
  badge: Match ']'
  vars: { ch: "]", idx: 2, popped: "[" }
  array:
    name: input
    values: ["(", "[", "]", ")"]
    pointers: { ch: 2 }
    found: [1, 2]
    dimmed: [0]
  stack:
    name: stack
    items: ["("]
    action: pop "[" == pairs["]"]
  note: Closing ']' matches top of stack '[' — pop it.
- line: 9
  badge: Valid!
  vars: { ch: ")", idx: 3, popped: "(" }
  array:
    name: input
    values: ["(", "[", "]", ")"]
    found: [0, 1, 2, 3]
  stack:
    name: stack
    items: []
    action: stack empty → True
  output: ["Balanced expression: True"]
  note: All brackets matched and the stack is empty — return True!
\`\`\`
`;
