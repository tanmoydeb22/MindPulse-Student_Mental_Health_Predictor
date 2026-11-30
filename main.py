import pandas as pd
import joblib
from fastapi import FastAPI
from pydantic import BaseModel, Field
from typing import Literal
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

class StudentData(BaseModel):
    age: int = Field(..., ge=10, le=100, description="Age of the student")
    gender: Literal['Male', 'Female', 'Other'] = Field(..., description="Gender of the student")
    country: str = Field(..., description="Country of the student")
    Academic_Level: Literal['High School', 'Undergraduate', 'Graduate'] = Field(..., description="Academic level of the student")
    Most_Used_Platform: Literal[
        'Facebook', 'LinkedIn', 'Instagram', 'Snapchat', 'Twitter',
        'YouTube', 'TikTok', 'LINE', 'KakaoTalk', 'VKontakte', 'WhatsApp', 'WeChat'
    ] = Field(..., description="Most used platform")
    Purpose_Of_Use: Literal['Entertainment', 'Networking', 'Education', 'News'] = Field(..., description="Purpose of use")
    Avg_Daily_Usage_Hours: float = Field(..., ge=0, le=24, description="Average daily usage hours")
    Daily_Unlocks: int = Field(..., ge=0, description="Daily unlocks")
    Study_Hours: float = Field(..., ge=0, le=24, description="Study hours")
    Physical_Activity_Hours: float = Field(..., ge=0, le=24, description="Physical activity hours")
    Sleep_Hours_Per_Night: float = Field(..., ge=0, le=24, description="Sleep hours per night")
    Stress_Level: Literal['Low', 'Medium', 'High', 'Very High'] = Field(..., description="Stress level")

model = joblib.load('Mental_Health_Pipeline.pkl')

# Response model for prediction
class PredictionResponse(BaseModel):
    prediction: float = Field(..., description="Predicted mental health status")

@app.get('/')
def greet():
    return "Hello! Welcome to the Mental Health Prediction API."

top_countries = ['Other', 'USA', 'India', 'UK', 'Canada', 'Australia', 'Germany', 'Mexico', 'France', 'Turkey']

@app.post('/predict', response_model=PredictionResponse)
def predict_mental_health(features: StudentData):
    country_group = features.country if features.country in top_countries else 'Other'
    input_row = pd.DataFrame([{
        'Age': features.age,
        'Gender': features.gender,
        'Country': country_group,
        'Academic_Level': features.Academic_Level,
        'Most_Used_Platform': features.Most_Used_Platform,
        'Purpose_Of_Use': features.Purpose_Of_Use,
        'Avg_Daily_Usage_Hours': features.Avg_Daily_Usage_Hours,
        'Daily_Unlocks': features.Daily_Unlocks,
        'Study_Hours': features.Study_Hours,
        'Physical_Activity_Hours': features.Physical_Activity_Hours,
        'Sleep_Hours_Per_Night': features.Sleep_Hours_Per_Night,
        'Stress_Level': features.Stress_Level,
        'Country_Group': country_group
    }])

    prediction = float(model.predict(input_row)[0])
    return PredictionResponse(prediction=prediction)