# Mehubarot Demo

PRD: חיבורימות (Hiburimot)
Conference Networking App
1. Product Overview
חיבורימות is a mobile-first networking application designed for professional conferences and seminars.
 Its purpose is to help participants build, visualize, and explore professional connections made during an event — in a way that is engaging, simple, and visually appealing.
The app emphasizes:
Active participation during the event
A shared, transparent view of the emerging professional network
Discovery of meaningful connections beyond immediate interactions

2. Goals & Success Criteria
Primary Goal
Enable conference participants to easily connect with others and understand the structure of the event’s professional network.
Secondary Goals
Encourage participants to proactively meet new people
Create a sense of collective achievement (“look how connected we are”)
Help users identify influential or well-connected participants
Surface hidden opportunities for collaboration
Success Metrics
% of participants who complete a profile
Average number of connections per participant
% of users who add at least one connection during the event
Engagement with network visualization (views, interactions)
Post-event retention (users revisiting the app)

3. Target Audience
Non-technical, non-data-savvy users
Professionals attending conferences, seminars, or cultural / philanthropic events
Users who value clarity, aesthetics, and minimal cognitive load
UX Principles
Clean, simple, intuitive UI
No technical jargon
Visual-first explanations
Minimal required actions to create value

4. Language & Branding
Primary language: Hebrew (RTL support required)
App name: חיבורימות
Tone: friendly, inclusive, professional

5. Core User Journey
Onboarding
User signs up and creates a personal profile
Profile completion is encouraged but lightweight


During the Event
Users add connections with:
People they already spoke with
People they want to speak with in the future
Connections are added manually via the app


Exploration
Users can view:
The full event network
Their personal network
Aggregate insights and rankings


Reflection


Users see how connected they are relative to others
They discover new people worth approaching

6. User Profile
Required / Core Fields
Full Name
Phone Number
Email Address
Optional / Enrichment Fields
Social Account (e.g. LinkedIn / Instagram – free text or URL)
City of Residence
Selection from a closed list of Israeli cities
Field of Occupation (closed list):
Philanthropy
Cultural Center
Entrepreneurship
Artist


“What I can teach / offer others at the seminar”
Free text
Shown prominently to encourage interaction

7. Connections
Add Connection Interface
Users can add a connection to another participant and define the connection type:
“Want to talk in the future”
“We talked and want to continue”
Connection Management
Users can delete connections they created
Deleting a connection removes the edge from the network graph
Connections are directional or undirected (TBD — default assumption: undirected)

8. Network Visualization
Full Network View
Interactive graph representing all participants (nodes) and connections (edges)
Users can:
Zoom and pan
Click a node to see profile details
Highlight specific paths or relationships
Graph Overview Panel
Filter connections by organization / occupation
Toggle button:
Show only cross-organizational connections
Helps identify interdisciplinary links

9. My Network Panel
A personalized, focused view
Shows:
The user at the center
Direct connections only (first-degree)


Designed to help users quickly understand:
Who they already know
Where they might want to expand

10. Analytics & Insights Panel
Network-Level Metrics
Total number of participants
Total number of connections
Network density
Participant-Level Metrics (Leaderboard Style)
Number of connections (degree)
Betweenness centrality score (simplified explanation required in UI)
Ranking relative to others (optional anonymity toggle)


Aggregations
Aggregation by:
Field of occupation
City of residence
Used to show participation diversity and connectivity patterns

11. Geographic Visualization
Map or chart showing distribution of participants by city
Based on the “City of Residence” profile field
Purpose:
Highlight geographic diversity
Encourage cross-region connections

12. Non-Goals (Explicitly Out of Scope)
Messaging or chat functionality
Matching or recommendation algorithms (v1)
External social network syncing
Post-event long-term networking platform

13. Open Questions / Assumptions
Is login phone-based, email-based, or event-code based?
Are connections mutual by default or require confirmation?
Should leaderboards be opt-in to avoid social pressure?
Is the app event-specific or persistent across events?

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ad6cb8a5-2468-4102-be5b-400942fb9fdb).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
