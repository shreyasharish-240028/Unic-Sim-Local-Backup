'use client';

import React from 'react';
import countryList from 'react-select-country-list';
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";

type CountryOption = {
  label: string;
  value: string;
};

interface Props {
  value: string;
  onChange: (value: string) => void;
}

const CountrySelect: React.FC<Props> = ({ value, onChange }) => {
  const options: CountryOption[] = countryList().getData();

  return (
    <div className="space-y-2">
      <Label htmlFor="country">Country of Residence</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id="country" className="w-full mt-2 border border-black">
          <SelectValue placeholder="Select your country" />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default CountrySelect;
