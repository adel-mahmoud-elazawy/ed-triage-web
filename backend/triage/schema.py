"""Request / response schemas for the triage API.

The request contains only what a clinician can actually measure or ask at the
triage desk. Everything the model also needs but that can be calculated
(age group, shift, season, MAP, pulse pressure, shock index, BMI ...) is derived
server-side in `features.py`, exactly as in the training data.

Columns the notebook removed before training (`patient_id`, `triage_nurse_id`,
`disposition`, `ed_los_hours`) are intentionally NOT accepted: they are
identifiers or only known after the visit (data leakage).
"""

from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

# --------------------------------------------------------------------------- #
# Categorical vocabularies (taken from the training data)
# --------------------------------------------------------------------------- #
SiteId = Literal["SITE-HEL-01", "SITE-HEL-02", "SITE-OUL-01", "SITE-TMP-01", "SITE-TUR-01"]
ArrivalMode = Literal["ambulance", "brought_by_family", "helicopter", "police", "transfer", "walk-in"]
ArrivalDay = Literal["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
Sex = Literal["F", "M", "Other"]
Language = Literal["Arabic", "English", "Estonian", "Finnish", "Other", "Russian", "Somali", "Swedish"]
InsuranceType = Literal["military", "none", "private", "public", "unknown"]
TransportOrigin = Literal[
    "home", "nursing_home", "other_hospital", "outdoor", "public_space", "school", "workplace"
]
PainLocation = Literal[
    "abdomen", "back", "chest", "extremity", "head", "multiple", "none", "pelvis", "unknown"
]
MentalStatus = Literal["agitated", "alert", "confused", "drowsy", "unresponsive"]
ChiefComplaintSystem = Literal[
    "ENT",
    "cardiovascular",
    "dermatological",
    "endocrine",
    "gastrointestinal",
    "genitourinary",
    "infectious",
    "musculoskeletal",
    "neurological",
    "ophthalmic",
    "other",
    "psychiatric",
    "respiratory",
    "trauma",
]


class PatientInput(BaseModel):
    """Information available at the moment of triage."""

    model_config = ConfigDict(extra="forbid")

    # --- Arrival ---------------------------------------------------------- #
    site_id: SiteId
    arrival_mode: ArrivalMode
    transport_origin: TransportOrigin
    arrival_day: ArrivalDay
    arrival_hour: int = Field(ge=0, le=23)
    arrival_month: int = Field(ge=1, le=12)

    # --- Patient ---------------------------------------------------------- #
    age: int = Field(ge=0, le=120)
    sex: Sex
    language: Language
    insurance_type: InsuranceType
    weight_kg: float = Field(ge=1, le=300)
    height_cm: float = Field(ge=30, le=230)

    # --- Presenting complaint --------------------------------------------- #
    chief_complaint_system: ChiefComplaintSystem
    mental_status_triage: MentalStatus
    pain_location: PainLocation
    # null = pain score not recorded (the notebook encodes this as -1 -> NaN)
    pain_score: Optional[int] = Field(default=None, ge=0, le=10)

    # --- History (previous 12 months) -------------------------------------- #
    num_prior_ed_visits_12m: int = Field(ge=0, le=50)
    num_prior_admissions_12m: int = Field(ge=0, le=50)
    num_active_medications: int = Field(ge=0, le=60)
    num_comorbidities: int = Field(ge=0, le=40)

    # --- Vital signs ------------------------------------------------------- #
    heart_rate: float = Field(ge=20, le=260)
    spo2: float = Field(ge=50, le=100)
    gcs_total: int = Field(ge=3, le=15)
    news2_score: int = Field(ge=0, le=20)
    # Optional vitals: null = not measured (blood pressure is missing as a pair
    # in the training data, so both or neither must be supplied).
    systolic_bp: Optional[float] = Field(default=None, ge=40, le=300)
    diastolic_bp: Optional[float] = Field(default=None, ge=20, le=200)
    respiratory_rate: Optional[float] = Field(default=None, ge=4, le=70)
    temperature_c: Optional[float] = Field(default=None, ge=30, le=44)

    @model_validator(mode="after")
    def _bp_is_a_pair(self) -> "PatientInput":
        if (self.systolic_bp is None) != (self.diastolic_bp is None):
            raise ValueError("Provide both systolic and diastolic blood pressure, or neither.")
        return self


# --------------------------------------------------------------------------- #
# Response
# --------------------------------------------------------------------------- #
class LevelProbability(BaseModel):
    level: int
    label: str
    probability: float


class ClinicalFlag(BaseModel):
    key: str
    label: str


class DerivedValues(BaseModel):
    age_group: str
    shift: str
    season: str
    bmi: float
    mean_arterial_pressure: Optional[float]
    pulse_pressure: Optional[float]
    shock_index: Optional[float]
    missing_measurements: int


class PredictionResponse(BaseModel):
    predicted_level: int
    predicted_label: str
    confidence: float
    high_acuity_probability: float  # P(level 1) + P(level 2)
    probabilities: list[LevelProbability]
    flags: list[ClinicalFlag]
    derived: DerivedValues


class HealthResponse(BaseModel):
    status: Literal["ok"]
    model_loaded: bool
    model_source: Optional[str] = None
    detail: Optional[str] = None
