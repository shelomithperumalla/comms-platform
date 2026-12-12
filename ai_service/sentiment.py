from fastapi import APIRouter
from pydantic import BaseModel, Field
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

router = APIRouter()
analyzer = SentimentIntensityAnalyzer()


class SentimentIn(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


@router.post("/ai/sentiment")
def analyze_sentiment(body: SentimentIn):
    score = analyzer.polarity_scores(body.text)["compound"]  # -1 to +1
    if score >= 0.05:
        label = "positive"
    elif score <= -0.05:
        label = "negative"
    else:
        label = "neutral"
    return {"sentiment": label, "score": score}