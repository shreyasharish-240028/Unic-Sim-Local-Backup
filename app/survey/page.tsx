'use client';

import { useState, useMemo, useEffect } from 'react';
import axios from 'axios';
import countryList from 'react-select-country-list';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';

const CountrySelect = dynamic(() => import('../components/country-select'), {
  ssr: false,
});

type FormState = {
  age: string;
  gender: string;
  country: string;
  education_level: string;
  experience_field: string;
  STEM: string;
  taken_ENTP_course: string;
  participated_competition: string;
  started_managed_business: string;
  decision_comfort_under_uncertainty: string;
  sought_expert_business_advice: string;
};

export default function SurveyPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>({
    age: '',
    gender: '',
    country: '',
    education_level: '',
    experience_field: '',
    STEM: '',
    taken_ENTP_course: '',
    participated_competition: '',
    started_managed_business: '',
    decision_comfort_under_uncertainty: '',
    sought_expert_business_advice: '',
  });

  const [submitted, setSubmitted] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const options = useMemo(() => countryList().getData(), []);

  useEffect(() => {

    const token = localStorage.getItem('jwt');
    if (!token) {
        router.push('/login'); // Redirect to login if not authenticated
    } else {
      setIsLoggedIn(true);
    }
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(false);

    try {
      const token = localStorage.getItem('jwt');
      if (!token) {
        alert('You must be logged in to submit the survey');
        router.push('/login'); // Redirect to login if not authenticated
        return;
      }
      await axios.post('http://127.0.0.1:5000/api/survey', form
        , {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setSubmitted(true);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        alert('Session expired. Please log in again.');
        localStorage.removeItem('jwt'); // Clear token
        router.push('/login'); // Redirect to login
      } else {
        alert('Error submitting survey: ' + (err as Error).message);
        }
    }
  };

  if (submitted) {
    return <p className="p-4 text-green-600">Thank you for completing the survey</p>;
  }
  
  if (!isLoggedIn) {
    return <p>Redirecting to login...</p>;
  }

  return (
    <div className="p-4 max-w-md mx-auto">
      <h2 className="text-xl font-bold mb-4">Survey</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Age dropdown */}
        <div>
          <label className="block mb-1">Age</label>
          <select
            className="w-full border p-2"
            value={form.age}
            onChange={(e) => setForm({ ...form, age: e.target.value })}
            required
          >
            <option value="">Select age range</option>
            <option value="18-24">18-24</option>
            <option value="25-34">25-34</option>
            <option value="35-44">35-44</option>
            <option value="45-54">45-54</option>
            <option value="55-64">55-64</option>
            <option value="65-100">65-100</option>
          </select>
        </div>

        {/* Gender Radio Buttons */}
        <div>
          <label className="block mb-1">Gender</label>
          <div className="flex gap-4">
            {['Male', 'Female', 'Non-binary'].map((genderOption) => (
              <label key={genderOption} className="flex items-center gap-1">
                <input
                  type="radio"
                  name="gender"
                  value={genderOption}
                  checked={form.gender === genderOption}
                  onChange={() => setForm({ ...form, gender: genderOption })}
                  required
                />
                {genderOption}
              </label>
            ))}
          </div>
        </div>

        {/* Country Select */}
        <CountrySelect
            value={form.country}
            onChange={(val) => setForm({ ...form, country: val })}
        />

        {/* Education Level Select */}
        <div>
            <label className="block mb-1">Highest Completed Education Level</label>
            <select
              className="w-full border p-2"
              value={form.education_level}
              onChange={(e) => setForm({ ...form, education_level: e.target.value })}
              required
            >
                <option value="">Select education level</option>
                <option value="High School">High School</option>
                <option value="Associate Degree">Associate Degree</option>
                <option value="Bachelor's Degree">Bachelor's Degree</option>
                <option value="Master's Degree">Master's Degree</option>
                <option value="Doctorate">Doctorate</option>
                <option value="Other">Other</option>
            </select>
        </div>

        {/* Experience Field Select */}
        <div>
            <label className="block mb-1">Which field best describes your current or most recent area of study/work?</label>
            <select
                className="w-full border p-2"
                value={form.experience_field}
                onChange={(e) => setForm({ ...form, experience_field: e.target.value })}
                required
            >
                <option value="">Select field of experience</option>
                <option value="Business or Management">Business or Management</option>
                <option value="Engineering or Technology">Engineering or Technology</option>
                <option value="Computer Science or Data Science">Computer Science or Data Science</option>
                <option value="Social Science">Social Science</option>
                <option value="Natural Science">Natural Science</option>
                <option value="Arts or Humanities">Arts or Humanities</option>
                <option value="Other">Other</option>
          </select>
        </div>

        {/* STEM Background Radio Buttons */}
        <div>
          <label className="block mb-1">Do you consider yourself a STEM student (Science, Technology, Engineering, or Mathematics)?</label>
          <div className="flex gap-4">
            {['Yes', 'No'].map((option) => (
              <label key={option} className="flex items-center gap-1">
                <input
                  type="radio"
                  name="STEM"
                  value={option}
                  checked={form.STEM === option}
                  onChange={() => setForm({ ...form, STEM: option })}
                  required
                />
                {option}
              </label>
            ))}
          </div>
        </div>

        {/* Taken Entrepreneurship Course Radio Buttons */}
        <div>
          <label className="block mb-1">Have you taken any formal courses related to entrepreneurship, innovation, or business strategy?</label>
          <div className="flex gap-4">
            {['Yes', 'No'].map((option) => (
              <label key={option} className="flex items-center gap-1">
                <input
                  type="radio"
                  name="taken_ENTP_course"
                  value={option}
                  checked={form.taken_ENTP_course === option}
                  onChange={() => setForm({ ...form, taken_ENTP_course: option })}
                  required
                />
                {option}
              </label>
            ))}
          </div>
        </div>

        {/* Participated in Competition Radio Buttons */}
        <div>
          <label className="block mb-1">Have you participated in any business incubator, accelerator, or startup competition?</label>
          <div className="flex gap-4">
            {['Yes', 'No'].map((option) => (
              <label key={option} className="flex items-center gap-1">
                <input
                  type="radio"
                  name="participated_competition"
                  value={option}
                  checked={form.participated_competition === option}
                  onChange={() => setForm({ ...form, participated_competition: option })}
                  required
                />
                {option}
              </label>
            ))}
          </div>
        </div>

        {/* Started or Managed Business Radio Buttons */}
        <div>
          <label className="block mb-1">Have you ever started or managed a business (including side-projects or startups)?</label>
          <div className="flex gap-4">
            {['Yes', 'No'].map((option) => (    
              <label key={option} className="flex items-center gap-1">
                <input
                  type="radio"
                  name="started_managed_business"
                  value={option}
                  checked={form.started_managed_business === option}
                  onChange={() => setForm({ ...form, started_managed_business: option })}
                  required
                />
                {option}
              </label>
            ))}
          </div>
        </div>

        {/* Decision Comfort Under Uncertainty Radio Buttons */}
        <div>
          <label className="block mb-1">How comfortable are you making decisions when the outcome is uncertain?</label>
          <div className="flex gap-4">
            {['Very Comfortable', 'Somewhat Comfortable', 'Neutral', 'Somewhat Uncomfortable', 'Very Uncomfortable'].map((option) => (
              <label key={option} className="flex items-center gap-1">
                <input
                  type="radio"
                  name="decision_comfort_under_uncertainty"
                  value={option}
                  checked={form.decision_comfort_under_uncertainty === option}
                  onChange={() => setForm({ ...form, decision_comfort_under_uncertainty: option })}
                  required
                />
                {option}
              </label>
            ))}
          </div>
        </div>

        {/* Sought Expert Business Advice Radio Buttons */}
        <div>
          <label className="block mb-1">Have you ever sought expert advice or mentorship before making a business-related decision?</label>
          <div className="flex gap-4">
            {['Yes', 'No'].map((option) => (
              <label key={option} className="flex items-center gap-1">
                <input
                  type="radio"
                  name="sought_expert_business_advice"
                  value={option}
                  checked={form.sought_expert_business_advice === option}
                  onChange={() => setForm({ ...form, sought_expert_business_advice: option })}
                  required
                />
                {option}
              </label>
            ))}
          </div>
        </div>


        {/* Submit button */}
        <div>
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
          >
            Submit Survey
          </button>
        </div>
      </form>
    </div>
  );
}
