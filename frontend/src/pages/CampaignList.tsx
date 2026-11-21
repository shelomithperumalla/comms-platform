import { useEffect, useState } from "react";
import { api } from "../api/client";

type Campaign = {
  id: number;
  title: string;
  location: string;
  status: string;
};

type Props = { refreshKey: number };

function CampaignList({ refreshKey }: Props) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  // Reload the list whenever refreshKey changes
  useEffect(() => {
    api
      .get<Campaign[]>("/campaigns/")
      .then((res) => setCampaigns(res.data))
      .catch(() => setCampaigns([]));
  }, [refreshKey]);

  return (
    <section style={{ maxWidth: 480, margin: "24px auto", textAlign: "left" }}>
      <h2>Campaigns</h2>
      {campaigns.length === 0 && <p>No campaigns yet.</p>}
      <ul>
        {campaigns.map((c) => (
          <li key={c.id}>
            {c.title}
            {c.location && ` - ${c.location}`} ({c.status})
          </li>
        ))}
      </ul>
    </section>
  );
}

export default CampaignList;