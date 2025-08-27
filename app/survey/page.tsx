'use client';

import { useState } from 'react';
import axios from 'axios';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import RequireAuth from '../components/require-auth';


const CountrySelect = dynamic(() => import('../components/country-selection'), {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(false);

    const missingFields = Object.entries(form).filter(([, value]) => value.trim() === '');
    if (missingFields.length > 0) {
      alert('Please complete all questions before submitting the survey.');
      return;
    }

    try {
      await axios.post(`${process.env.NEXT_PUBLIC_SERVER_URL}/survey`, form, {
        withCredentials: true,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });
      setSubmitted(true);
      router.push('/risk-aversion-intro');
    } catch {
      setSubmitted(false);
      alert('Failed to submit survey. Please try again.');
    }
  };

  if (submitted) return <p className="p-4 text-green-600">Thank you for completing the survey</p>;

  const renderSelect = (
    label: string,
    value: string,
    onChange: (val: string) => void,
    options: string[],
    placeholder: string
  ) => (
    <div className="space-y-1">
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full mt-2 border border-black">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  const renderRadioGroup = (label: string, name: keyof FormState, options: string[]) => (
    <div className="space-y-1">
      <Label>{label}</Label>
      <div className="mt-2">
        <RadioGroup
          value={form[name]}
          onValueChange={(val) => setForm({ ...form, [name]: val })}
        >
          {options.map((option) => (
            <div key={option} className="flex items-center space-x-2">
              <RadioGroupItem
                value={option}
                id={`${name}-${option}`}
                className="
                  border-black
                  data-[state=checked]:border-black
                  data-[state=checked]::bg-white 
                  data-[state=checked]:before:bg-black
                "
              />
              <Label htmlFor={`${name}-${option}`}>{option}</Label>
            </div>
          ))}
        </RadioGroup>
      </div>
    </div>
  );


  return (
    <RequireAuth>
      <div className="p-4 max-w-xl mx-auto">
        <h2 className="text-2xl font-semibold mb-6 text-center mb-12">Survey</h2>
        
        {/*SKIP BUTTON REMOVE BEFORE FINAL DEPLOY*/}
        <div className="w-full mb-6">
          <button 
          onClick= {() => router.push("/experiment/intro")}
          className = "w-full bg-teal-500 hover:bg-teal-900 dark:bg-slate-200 hover:bg-slate-700 text-white dark:text-black font-semibold py-2 rounded shadow-md transition-colors"
          >
            Skip to Experiment
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">


          <div className= "p-6 rounded-lg space-y-6">
            {renderSelect('Age', form.age, (val) => setForm({ ...form, age: val }), ['18-24', '25-34', '35-44', '45-54', '55-64', '65-100'], 'Select age range')}
            {renderRadioGroup('Gender', 'gender', ['Male', 'Female', 'Non-binary'])}
            
            <div className="w-full max-w-xl">
              <CountrySelect
                value={form.country}
                onChange={(val) => setForm({ ...form, country: val })}
              />
            </div>
            {renderSelect('Highest Completed Education Level', form.education_level, (val) => setForm({ ...form, education_level: val }), ['High School', 'Associate Degree', "Bachelor's Degree", "Master's Degree", 'Doctorate', 'Other'], 'Select education level')}
            {renderSelect('Which field best describes your current or most recent area of study/work?', form.experience_field, (val) => setForm({ ...form, experience_field: val }), ['Business or Management', 'Engineering or Technology', 'Computer Science or Data Science', 'Social Science', 'Natural Science', 'Arts or Humanities', 'Other'], 'Select field of experience')}
            {renderRadioGroup('Are you a STEM student (Science, Technology, Engineering, or Mathematics)?', 'STEM', ['Yes', 'No'])}
            {renderRadioGroup('Have you taken any formal courses related to entrepreneurship, innovation,or business strategy?', 'taken_ENTP_course', ['Yes', 'No'])}
            {renderRadioGroup('Have you participated in any business incubator, accelerator, or startup competition?', 'participated_competition', ['Yes', 'No'])}
            {renderRadioGroup('Have you ever started or managed a business (including side-projects or startups)?', 'started_managed_business', ['Yes', 'No'])}
            {renderRadioGroup('How comfortable are you making decisions when the outcome is uncertain?', 'decision_comfort_under_uncertainty', ['Very Comfortable', 'Somewhat Comfortable', 'Neutral', 'Somewhat Uncomfortable', 'Very Uncomfortable'])}
            {renderRadioGroup('Have you ever sought expert advice or mentorship before making a business related decision?', 'sought_expert_business_advice', ['Yes', 'No'])}
          </div>

          <div>
            <Button type="submit" className="w-full">
              Submit Survey
            </Button>
          </div>
        </form>
      </div>
    </RequireAuth>
  );
}
